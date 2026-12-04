import React from 'react';
import styles from './Badge.module.css';

export type BadgeTone = 'amber' | 'neutral' | 'green' | 'red' | 'brand';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]} ${className}`}>{children}</span>
  );
}
