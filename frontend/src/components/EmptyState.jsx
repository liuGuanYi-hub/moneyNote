const EmptyState = ({ icon = 'fa-box-open', title, description, action }) => (
  <div className="empty-state">
    <i className={`fas ${icon}`}></i>
    <div className="empty-title">{title}</div>
    {description && <div className="empty-desc">{description}</div>}
    {action && (
      <button
        type="button"
        className="pb-pill-btn is-dark"
        style={{ marginTop: 14 }}
        onClick={action.onClick}
      >
        {action.label}
      </button>
    )}
  </div>
);

export default EmptyState;
