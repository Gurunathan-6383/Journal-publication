export default function Loading({ text = 'Loading...' }) {
  return (
    <div className="py-16 flex flex-col items-center justify-center text-gray-500">
      <div className="w-9 h-9 border-4 border-brand-100 border-t-brand-500 rounded-full animate-spin" />
      <p className="mt-3 text-sm">{text}</p>
    </div>
  );
}
