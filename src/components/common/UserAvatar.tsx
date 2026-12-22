interface UserAvatarProps {
  avatarUrl?: string | null;
  name?: string;
  size?: number;
  className?: string;
}

/**
 * Renders the user's uploaded profile photo when available, or a clean
 * Google-style blank user silhouette avatar when no photo has been set.
 */
export function UserAvatar({
  avatarUrl,
  name = 'User',
  size = 32,
  className = '',
}: UserAvatarProps) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        width={size}
        height={size}
        className={`user-avatar-img ${className}`.trim()}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={`user-avatar-default ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-label={name}
    >
      <svg
        viewBox="0 0 40 40"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="20" cy="20" r="20" className="avatar-bg-circle" />
        <circle cx="20" cy="15" r="6.6" className="avatar-fg-shape" />
        <path
          d="M7.8 34.6C9.9 28.9 14.5 25.5 20 25.5C25.5 25.5 30.1 28.9 32.2 34.6C28.9 37.9 24.7 40 20 40C15.3 40 11.1 37.9 7.8 34.6Z"
          className="avatar-fg-shape"
        />
      </svg>
    </span>
  );
}

export function resizeAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select an image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const target = 240;
        const canvas = document.createElement('canvas');
        canvas.width = target;
        canvas.height = target;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, target, target);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
