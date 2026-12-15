export default function Avatar({ user, size = 'normal' }) {
  const initials =
    user?.displayName
      ?.split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2) || 'BL';
  const avatarUrl =
    user?.avatarUrl || (user?.avatarFileId ? `/api/users/avatar/${user.avatarFileId}` : '');
  return (
    <span
      className={`avatar avatar-${size}`}
      style={{ '--avatar': user?.avatarColor || '#476b59' }}
      aria-hidden="true"
    >
      {avatarUrl && (
        <img src={avatarUrl} alt="" onError={(event) => event.currentTarget.remove()} />
      )}
      {initials}
    </span>
  );
}
