import React from 'react'

// Catches render errors so a single bad message/diagram can't white-screen the
// whole app. Shows a recovery card instead.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Render error caught by ErrorBoundary:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="errbound">
          <div className="errbound__card">
            <div className="errbound__icon">⚠</div>
            <h2 className="errbound__title">Что-то пошло не так</h2>
            <p className="errbound__text">
              Произошла ошибка при отрисовке. Это не повредило твоим данным —
              перезагрузи приложение.
            </p>
            <pre className="errbound__detail">{String(this.state.error?.message || this.state.error)}</pre>
            <button className="btn btn--primary" onClick={() => window.location.reload()}>
              Перезагрузить
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
