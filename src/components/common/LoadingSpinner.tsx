interface Props {
  size?: 'sm' | 'md' | 'lg'
  text?: string
}
export default function LoadingSpinner({ size = 'md', text }: Props) {
  const sz = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' }[size]
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className={`${sz} border-4 border-green-200 border-t-green-600 rounded-full animate-spin`} />
      {text && <p className="text-sm text-gray-500">{text}</p>}
    </div>
  )
}
