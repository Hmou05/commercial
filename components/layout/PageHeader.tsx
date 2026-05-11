type PageHeaderProps = {
  title: string
  description?: string
}


export default function PageHeader({
  title,
  description
}: PageHeaderProps) {
  return (
    <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
    </div>
  )
}