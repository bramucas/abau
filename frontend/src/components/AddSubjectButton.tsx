interface AddSubjectButtonProps {
  onClick: () => void;
}

export function AddSubjectButton({ onClick }: AddSubjectButtonProps) {
  return (
    <button
      className="w-full rounded-xl px-3 py-2 flex items-center justify-center transition-colors bg-white border-2 border-dashed border-gray-300 hover:border-indigo-300"
      onClick={onClick}
    >
      <span className="text-sm lg:text-base text-gray-400">+ Engadir materia</span>
    </button>
  );
}
