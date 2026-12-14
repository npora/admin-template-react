import { appTitle } from '../../config/app'

export default function Brand() {
  return (
    <div className="brand">
      <span aria-hidden="true">{appTitle.charAt(0).toUpperCase()}</span>
      {appTitle}
    </div>
  )
}
