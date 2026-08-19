import React from 'react';
import styled from 'styled-components';

const Card = ({ title, value, percentage, icon, fillWidth }) => {
  return (
    <StyledWrapper>
      <div className="card">
        <div className="header">
          <span className="icon">{icon}</span>
          <div className="title-group">
            <p className="title">{title}</p>
            {percentage && (
              <p className="percentage">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1792 1792" fill="currentColor" height={16} width={16}>
                  <path d="M1408 1216q0 26-19 45t-45 19h-896q-26 0-45-19t-19-45 19-45l448-448q19-19 45-19t45 19l448 448q19 19 19 45z" />
                </svg>
                {percentage}%
              </p>
            )}
          </div>
        </div>
        <div className="content">
          <p className="value">{value}</p>
          <div className="progress-bar">
            <div className="fill" style={{ width: fillWidth || '50%' }}></div>
          </div>
        </div>
      </div>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  .card {
    padding: 1.5rem;
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
    transition: transform 0.2s ease;
    &:hover {
      transform: translateY(-4px);
    }
  }

  .header {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .icon {
    background: #0052CC;
    padding: 0.5rem;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    svg {
      color: white;
      height: 1rem;
      width: 1rem;
    }
  }

  .title-group {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .title {
    font-size: 1rem;
    color: #1F2937;
    font-weight: 500;
  }

  .percentage {
    display: flex;
    align-items: center;
    color: #4CAF50;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .value {
    font-size: 1.5rem;
    font-weight: 700;
    color: #111827;
    margin: 1rem 0;
  }

  .progress-bar {
    height: 6px;
    background: #E5E7EB;
    border-radius: 3px;
    overflow: hidden;
  }

  .fill {
    height: 100%;
    background: #0052CC;
    transition: width 0.3s ease;
  }
`;

export default Card;