import bowlLogoIcon from '@/assets/icons/bowl-logo.svg';
import styles from './BrandLogo.module.css';

interface BrandLogoProps {
  size?: 'sm' | 'md';
}

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 22 : 26;
  return (
    <div className={`${styles.box} ${styles[size]}`} aria-hidden="true">
      <img src={bowlLogoIcon} alt="" width={iconSize} height={iconSize} />
    </div>
  );
}
