export default function EmptyState({ title = 'Nothing found', description = 'There is no content to display yet.', action }) {
  return (
    <div className="py-14 text-center border border-dashed border-gray-300 rounded-xl bg-gray-50">
      <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
      <p className="text-gray-500 mt-2 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
