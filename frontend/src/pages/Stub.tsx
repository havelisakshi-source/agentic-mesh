export default function Stub({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-24">
      <div className="glass rounded-xl p-10 text-center">
        <div className="text-tech mb-3">— Scheduled</div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 text-sm text-zinc-400 leading-relaxed">{body}</p>
      </div>
    </div>
  )
}