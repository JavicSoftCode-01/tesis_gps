import React, { CSSProperties, ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  badge?: string;
  badgeVariant?: 'blue' | 'danger' | 'success' | 'warning';
  className?: string;
  style?: CSSProperties;
  headerAction?: ReactNode;
}

export const Card: React.FC<CardProps> = ({
  children,
  title,
  subtitle,
  badge,
  badgeVariant = 'blue',
  className = '',
  style,
  headerAction,
}) => {
  const badgeColors = {
    blue: { bg: 'rgba(59, 130, 246, 0.15)', text: '#60a5fa', border: 'rgba(59, 130, 246, 0.3)' },
    danger: { bg: 'rgba(239, 68, 68, 0.15)', text: '#f87171', border: 'rgba(239, 68, 68, 0.3)' },
    success: { bg: 'rgba(16, 185, 129, 0.15)', text: '#34d399', border: 'rgba(16, 185, 129, 0.3)' },
    warning: { bg: 'rgba(245, 158, 11, 0.15)', text: '#fbbf24', border: 'rgba(245, 158, 11, 0.3)' },
  };

  const selectedBadge = badgeColors[badgeVariant];

  const cardStyle: CSSProperties = {
    background: 'linear-gradient(135deg, rgba(18, 24, 38, 0.85) 0%, rgba(13, 17, 28, 0.75) 100%)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    ...style,
  };

  return (
    <div className={`ui-card ${className}`} style={cardStyle}>
      {(title || badge || headerAction) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            paddingBottom: '14px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {title && (
                <h3
                  style={{
                    fontSize: '1.15rem',
                    fontWeight: 600,
                    color: '#f8fafc',
                    letterSpacing: '-0.01em',
                  }}
                >
                  {title}
                </h3>
              )}
              {badge && (
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: selectedBadge.bg,
                    color: selectedBadge.text,
                    border: `1px solid ${selectedBadge.border}`,
                  }}
                >
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p
                style={{
                  fontSize: '0.85rem',
                  color: '#94a3b8',
                  marginTop: '4px',
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</div>
    </div>
  );
};
