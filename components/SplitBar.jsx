export default function SplitBar({shares}) {
  const parts = shares.filter(part => Number(part.owes) > 0)
  if (!parts.length) return null
  return <div className="splitBar" aria-hidden="true">
    {parts.map(({member, owes}, i) =>
      <i key={member + ':' + i + ':' + owes} style={{flex: Number(owes), '--i': i}} />)}
  </div>
}
