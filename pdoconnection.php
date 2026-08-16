<?php
header('Content-Type: application/json; charset=utf-8');
require_once('pdoconnection.php');

// Set timezone to Asia/Kolkata (IST, UTC+5:30)
date_default_timezone_set('Asia/Kolkata');

// Current time and working hours check
$current_time = time();
$current_hour = (int)date('H', $current_time);
$current_day = (int)date('w', $current_time); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

// Initialize response
$response = [
    'status' => 'success',
    'message' => '',
    'data' => []
];

// Check if within working hours (9 AM to 7 PM IST) and not Sunday
if ($current_hour < 9 || $current_hour >= 19 || $current_day === 0) {
    $response['message'] = 'Outside working hours (9 AM to 7 PM IST) or Sunday. No lead reassignments processed.';
    echo json_encode($response);
    exit;
}

try {
    // Start a transaction for database updates
    $pdo->beginTransaction();

    // Fetch active agents (user_position = 3 and user_active = 'Y'), sorted by user_id
    $agents = [];
    $sql = "SELECT user_id FROM users WHERE user_position = 3 AND user_active = 'Y' ORDER BY user_id";
    $stmt = $pdo->query($sql);
    $agents = $stmt->fetchAll(PDO::FETCH_COLUMN, 0);

    if (empty($agents)) {
        $response['message'] = 'No active agents found with user_position = 3 and user_active = Y.';
        echo json_encode($response);
        $pdo->rollBack();
        exit;
    }

    // Pre-fetch all agent names
    $agent_ids = implode(',', $agents);
    $sql = "SELECT user_id, user_full_name FROM users WHERE user_id IN ($agent_ids)";
    $stmt = $pdo->query($sql);
    $agent_names = [];
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $agent_names[$row['user_id']] = $row['user_full_name'];
    }

    // Initialize agent index for round-robin assignment
    $agent_index = 0;
    $agent_count = count($agents);

    // Define a default user_id for assigned_by
    $default_assigned_by = 1; // TODO: Replace with a valid user_id (e.g., a system or admin user)

    // Prepare logging statement
    $log_stmt = $pdo->prepare("INSERT INTO lead_assignment_logs (lead_id, action, assigned_to, assigned_by, previous_agent, log_timestamp) VALUES (?, ?, ?, ?, ?, ?)");

    // Initialize array to track leads
    $leads_to_process = [];

    // Step 1: Identify agents with fewer than 9 fresh leads
    $sql = "
        SELECT u.user_id, u.user_full_name, COUNT(la.lead_id) AS fresh_lead_count
        FROM users u
        LEFT JOIN lead_assign la ON u.user_id = la.assigned_to AND la.lead_type = '0'
        WHERE u.user_position = 3 
          AND u.user_active = 'Y'
        GROUP BY u.user_id, u.user_full_name
        HAVING fresh_lead_count < 9
        ORDER BY fresh_lead_count ASC
    ";
    $stmt = $pdo->query($sql);
    $eligible_agents = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (!empty($eligible_agents)) {
        // First try to find unassigned leads
        $sql = "
            SELECT fs.ID AS lead_id, fs.submission_date AS followup_date
            FROM form_submissions fs
            LEFT JOIN lead_assign la ON fs.ID = la.lead_id
            WHERE la.lead_id IS NULL
            LIMIT 100
        ";
        $stmt = $pdo->query($sql);
        $unassigned_leads = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // If not enough unassigned leads, find disposed leads with conversion category 1 or 2
        $sql = "
            SELECT 
                la.lead_id,
                la.assigned_to AS current_agent,
                u.user_full_name AS current_agent_name,
                lf.status,
                lf.date AS followup_date,
                st.name AS status_name,
                st.conversion_category
            FROM lead_assign la
            JOIN users u ON la.assigned_to = u.user_id
            JOIN (
                SELECT lead_id, status, date
                FROM lead_followup
                WHERE (lead_id, date) IN (
                    SELECT lead_id, MAX(date)
                    FROM lead_followup
                    GROUP BY lead_id
                )
            ) lf ON la.lead_id = lf.lead_id
            JOIN status_type st ON lf.status = st.id
            WHERE la.lead_type = '1' -- Only disposed leads
              AND (st.conversion_category = 1 OR st.conversion_category = 2)
            ORDER BY la.assigned_at ASC
            LIMIT 100
        ";
        $stmt = $pdo->query($sql);
        $disposed_leads = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Assign leads to agents with fewer than 9 fresh leads
        $reassigned_leads = [];
        $agent_lead_targets = [];
        
        foreach ($eligible_agents as $agent) {
            // Determine how many leads to assign (to reach 10-20 fresh leads)
            $target_fresh_leads = rand(10, 20);
            $leads_to_assign = $target_fresh_leads - $agent['fresh_lead_count'];
            if ($leads_to_assign <= 0) continue;
            
            $agent_lead_targets[$agent['user_id']] = [
                'target' => $leads_to_assign,
                'assigned' => 0,
                'name' => $agent['user_full_name']
            ];
        }
        
        // Process unassigned leads first
        foreach ($unassigned_leads as $lead) {
            // Find agent with lowest percentage of target fulfilled
            $selected_agent_id = null;
            $lowest_percentage = 1.1; // Start above 100%
            
            foreach ($agent_lead_targets as $agent_id => $info) {
                if ($info['assigned'] >= $info['target']) continue;
                
                $percentage = $info['assigned'] / $info['target'];
                if ($percentage < $lowest_percentage) {
                    $lowest_percentage = $percentage;
                    $selected_agent_id = $agent_id;
                }
            }
            
            if ($selected_agent_id === null) break; // All agents have met their targets
            
            // Assign the lead
            $lead_id = $lead['lead_id'];
            $followup_date = strtotime($lead['followup_date']) ?: $current_time;
            $agent_lead_targets[$selected_agent_id]['assigned']++;
            
            // Insert lead assignment
            $sql = "INSERT INTO lead_assign (lead_id, assigned_to, assigned_by, lead_type, assigned_at) 
                    VALUES (?, ?, ?, '0', ?)";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$lead_id, $selected_agent_id, $default_assigned_by, date('Y-m-d H:i:s')]);
            
            // Log the assignment
            $log_stmt->execute([$lead_id, 'assign', $selected_agent_id, $default_assigned_by, null, date('Y-m-d H:i:s')]);
            
            // Add to tracking arrays
            $reassigned_leads[] = $lead_id;
            $leads_to_process[] = [
                'lead_id' => (int)$lead_id,
                'current_agent' => null,
                'current_agent_name' => null,
                'status_name' => 'New Lead',
                'conversion_category' => null,
                'lead_type' => '0',
                'followup_date' => date('Y-m-d H:i:s', $followup_date),
                'time_elapsed_hours' => 0.0,
                'duration_hours' => 4,
                'max_count' => 10,
                'status_count' => 1,
                'disposition' => 'assign',
                'skip_reason' => null,
                'new_agent' => (int)$selected_agent_id,
                'new_agent_name' => $agent_names[$selected_agent_id] ?? null,
                'next_assignment_datetime' => null,
                'newly_tagged' => true
            ];
        }
        
        // Now process disposed leads if needed
        foreach ($disposed_leads as $lead) {
            // Check if we still need to assign leads
            $all_targets_met = true;
            foreach ($agent_lead_targets as $info) {
                if ($info['assigned'] < $info['target']) {
                    $all_targets_met = false;
                    break;
                }
            }
            if ($all_targets_met) break;
            
            // Find agent with lowest percentage of target fulfilled
            $selected_agent_id = null;
            $lowest_percentage = 1.1;
            
            foreach ($agent_lead_targets as $agent_id => $info) {
                if ($info['assigned'] >= $info['target']) continue;
                
                $percentage = $info['assigned'] / $info['target'];
                if ($percentage < $lowest_percentage) {
                    $lowest_percentage = $percentage;
                    $selected_agent_id = $agent_id;
                }
            }
            
            if ($selected_agent_id === null) break;
            
            $lead_id = $lead['lead_id'];
            $current_agent = $lead['current_agent'];
            
            // Skip if the lead would be reassigned to the same agent
            if ($current_agent == $selected_agent_id) continue;
            
            $agent_lead_targets[$selected_agent_id]['assigned']++;
            
            // Update lead assignment
            $sql = "UPDATE lead_assign SET 
                    assigned_to = ?, 
                    assigned_by = ?, 
                    lead_type = '0', 
                    assigned_at = ? 
                    WHERE lead_id = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$selected_agent_id, $default_assigned_by, date('Y-m-d H:i:s'), $lead_id]);
            
            // Log the reassignment
            $log_stmt->execute([$lead_id, 'reassign', $selected_agent_id, $default_assigned_by, $current_agent, date('Y-m-d H:i:s')]);
            
            // Add to tracking arrays
            $reassigned_leads[] = $lead_id;
            $leads_to_process[] = [
                'lead_id' => (int)$lead_id,
                'current_agent' => (int)$current_agent,
                'current_agent_name' => $lead['current_agent_name'],
                'status_name' => $lead['status_name'],
                'conversion_category' => (int)$lead['conversion_category'],
                'lead_type' => '0',
                'followup_date' => $lead['followup_date'],
                'time_elapsed_hours' => 0.0,
                'duration_hours' => 4,
                'max_count' => 10,
                'status_count' => 1,
                'disposition' => 'reassign',
                'skip_reason' => null,
                'new_agent' => (int)$selected_agent_id,
                'new_agent_name' => $agent_names[$selected_agent_id] ?? null,
                'next_assignment_datetime' => null,
                'newly_tagged' => false
            ];
        }
        
        $response['balancing_details'] = [
            'eligible_agents' => count($eligible_agents),
            'reassigned_leads' => count($reassigned_leads),
            'agent_targets' => $agent_lead_targets
        ];
    }

    // Step 2: Rotate existing leads with conversion_category = 1 or 2
    $sql = "
        SELECT 
            la.lead_id,
            la.assigned_to,
            la.lead_type,
            la.assigned_at,
            lf.status,
            lf.date AS followup_date,
            st.name AS status_name,
            st.conversion_category,
            cc.duration_hours,
            cc.max_count,
            cu.user_full_name AS current_agent_name,
            (
                SELECT COUNT(*) 
                FROM lead_followup lf2 
                WHERE lf2.lead_id = la.lead_id AND lf2.status = lf.status
            ) AS status_count
        FROM lead_assign la
        LEFT JOIN (
            SELECT lead_id, status, date
            FROM lead_followup
            WHERE (lead_id, date) IN (
                SELECT lead_id, MAX(date)
                FROM lead_followup
                GROUP BY lead_id
            )
        ) lf ON la.lead_id = lf.lead_id
        LEFT JOIN status_type st ON lf.status = st.id
        LEFT JOIN convertion_category cc ON st.conversion_category = cc.id
        LEFT JOIN users cu ON la.assigned_to = cu.user_id
        WHERE (st.conversion_category = 1 OR st.conversion_category = 2)
          AND la.lead_type IN (0, 1)
    ";
    $stmt = $pdo->query($sql);
    $leads = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($leads as $row) {
        $lead_id = $row['lead_id'];
        $current_agent = $row['assigned_to'];
        $lead_type = $row['lead_type'];
        $current_agent_name = $row['current_agent_name'];
        $followup_date = strtotime($row['followup_date']);
        $status_id = $row['status'];
        $conversion_category = $row['conversion_category'];
        $status_name = $row['status_name'];
        $duration_hours = $row['duration_hours'];
        $max_count = $row['max_count'];
        $status_count = $row['status_count'];

        if (!$followup_date) {
            $leads_to_process[] = [
                'lead_id' => (int)$lead_id,
                'current_agent' => (int)$current_agent,
                'current_agent_name' => $current_agent_name,
                'status_name' => $status_name,
                'conversion_category' => $conversion_category ? (int)$conversion_category : null,
                'lead_type' => $lead_type,
                'followup_date' => null,
                'time_elapsed_hours' => null,
                'duration_hours' => $duration_hours ? (int)$duration_hours : null,
                'max_count' => $max_count ? (int)$max_count : null,
                'status_count' => (int)$status_count,
                'disposition' => 'skip',
                'skip_reason' => 'No follow-up date available',
                'new_agent' => null,
                'new_agent_name' => null,
                'next_assignment_datetime' => null,
                'newly_tagged' => false
            ];
            continue;
        }

        $time_elapsed_seconds = $current_time - $followup_date;
        $time_elapsed_hours = round($time_elapsed_seconds / 3600, 2);

        $reassign_after_seconds = $duration_hours * 3600;
        $next_assignment_timestamp = ($time_elapsed_seconds >= $reassign_after_seconds)
            ? $current_time + $reassign_after_seconds
            : $current_time + $reassign_after_seconds;

        $adjusted_timestamp = $next_assignment_timestamp;
        $hour = (int)date('H', $adjusted_timestamp);
        $day_of_week = (int)date('w', $adjusted_timestamp);

        if ($day_of_week === 0) {
            $adjusted_timestamp = strtotime('next Monday 09:00:00', $adjusted_timestamp - ($adjusted_timestamp % 86400));
        }
        $hour = (int)date('H', $adjusted_timestamp);
        if ($hour < 9) {
            $adjusted_timestamp = strtotime(date('Y-m-d 09:00:00', $adjusted_timestamp));
        } elseif ($hour >= 19) {
            $adjusted_timestamp = strtotime('next day 09:00:00', $adjusted_timestamp);
            $day_of_week = (int)date('w', $adjusted_timestamp);
            if ($day_of_week === 0) {
                $adjusted_timestamp = strtotime('next Monday 09:00:00', $adjusted_timestamp - ($adjusted_timestamp % 86400));
            }
        }

        $next_assignment_datetime = date('Y-m-d H:i:s', $adjusted_timestamp);

        if ($status_count > $max_count) {
            $sql = "UPDATE lead_assign SET lead_type = '2' WHERE lead_id = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$lead_id]);

            // Log the trash action
            $log_stmt->execute([$lead_id, 'trash', $current_agent, $default_assigned_by, $current_agent, date('Y-m-d H:i:s')]);

            $leads_to_process[] = [
                'lead_id' => (int)$lead_id,
                'current_agent' => (int)$current_agent,
                'current_agent_name' => $current_agent_name,
                'status_name' => $status_name,
                'conversion_category' => (int)$conversion_category,
                'lead_type' => '2',
                'followup_date' => $row['followup_date'],
                'time_elapsed_hours' => (float)$time_elapsed_hours,
                'duration_hours' => (int)$duration_hours,
                'max_count' => (int)$max_count,
                'status_count' => (int)$status_count,
                'disposition' => 'trash',
                'skip_reason' => null,
                'new_agent' => null,
                'new_agent_name' => null,
                'next_assignment_datetime' => null,
                'newly_tagged' => false
            ];
            continue;
        }

        if ($time_elapsed_seconds >= $reassign_after_seconds && $lead_type != 2) {
            $new_agent = $agents[$agent_index];
            $agent_index = ($agent_index + 1) % $agent_count;

            // Update lead assignment
            $sql = "UPDATE lead_assign SET 
                    assigned_to = ?, 
                    assigned_by = ?, 
                    lead_type = '0', 
                    assigned_at = ? 
                    WHERE lead_id = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$new_agent, $default_assigned_by, date('Y-m-d H:i:s'), $lead_id]);

            // Log the reassignment
            $log_stmt->execute([$lead_id, 'reassign', $new_agent, $default_assigned_by, $current_agent, date('Y-m-d H:i:s')]);

            $leads_to_process[] = [
                'lead_id' => (int)$lead_id,
                'current_agent' => (int)$current_agent,
                'current_agent_name' => $current_agent_name,
                'status_name' => $status_name,
                'conversion_category' => (int)$conversion_category,
                'lead_type' => '0',
                'followup_date' => $row['followup_date'],
                'time_elapsed_hours' => (float)$time_elapsed_hours,
                'duration_hours' => (int)$duration_hours,
                'max_count' => (int)$max_count,
                'status_count' => (int)$status_count,
                'disposition' => 'reassign',
                'skip_reason' => null,
                'new_agent' => (int)$new_agent,
                'new_agent_name' => $agent_names[$new_agent] ?? null,
                'next_assignment_datetime' => $next_assignment_datetime,
                'newly_tagged' => false
            ];
        } else {
            $leads_to_process[] = [
                'lead_id' => (int)$lead_id,
                'current_agent' => (int)$current_agent,
                'current_agent_name' => $current_agent_name,
                'status_name' => $status_name,
                'conversion_category' => (int)$conversion_category,
                'lead_type' => $lead_type,
                'followup_date' => $row['followup_date'],
                'time_elapsed_hours' => (float)$time_elapsed_hours,
                'duration_hours' => (int)$duration_hours,
                'max_count' => (int)$max_count,
                'status_count' => (int)$status_count,
                'disposition' => 'skip',
                'skip_reason' => 'Time elapsed less than duration (' . $time_elapsed_hours . ' < ' . $duration_hours . ' hours)',
                'new_agent' => null,
                'new_agent_name' => null,
                'next_assignment_datetime' => $next_assignment_datetime,
                'newly_tagged' => false
            ];
        }
    }

    // Commit the transaction
    $pdo->commit();

    // Prepare response
    if (empty($leads_to_process)) {
        $response['message'] = 'No leads found for processing.';
    } else {
        $response['message'] = 'Leads processed successfully.';
        $response['data'] = $leads_to_process;
    }

} catch (PDOException $e) {
    // Roll back the transaction on error
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    $response['status'] = 'error';
    $response['message'] = 'Database error: ' . $e->getMessage();
    error_log("Database error: " . $e->getMessage());
} catch (Exception $e) {
    // Roll back the transaction on error
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    $response['status'] = 'error';
    $response['message'] = 'Error: ' . $e->getMessage();
    error_log("General error: " . $e->getMessage());
}

echo json_encode($response, JSON_PRETTY_PRINT);
?> 