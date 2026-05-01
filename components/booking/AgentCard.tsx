type Agent = {
  id: string;
  name: string;
  role: string;
  experience: string;
};

type AgentCardProps = {
  agent: Agent;
  selected: boolean;
  onSelect: () => void;
};

export default function AgentCard({ agent, selected, onSelect }: AgentCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        "flex w-full items-center gap-3 rounded-2xl border px-4 py-4 text-left transition-all",
        selected
          ? "border-indigo-500 bg-indigo-50 shadow-md shadow-indigo-100"
          : "border-slate-200 bg-white hover:border-cyan-300 hover:shadow-sm",
      ].join(" ")}
    >
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 text-sm font-bold text-white">
        {agent.name
          .split(" ")
          .map((part) => part[0])
          .join("")
          .slice(0, 2)}
      </div>
      <div className="min-w-0">
        <p className="truncate font-semibold text-slate-900">{agent.name}</p>
        <p className="truncate text-sm text-slate-600">{agent.role}</p>
      </div>
      <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
        {agent.experience}
      </span>
    </button>
  );
}
