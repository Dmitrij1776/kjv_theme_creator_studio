export function StudioHeader({ children }) {
  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <div className="studio-brand">
          <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" width="42" height="42" />
          <span>KJV Theme Studio</span>
        </div>
        <div className="header-actions">{children}</div>
      </div>
    </header>
  );
}
