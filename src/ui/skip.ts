// The fragment on these two pages holds the chosen style and soundtrack.
document.querySelector('.skip')!.addEventListener('click', (event) => {
  if (!location.hash) return
  event.preventDefault()
  const main = document.querySelector('main')!
  main.focus({ preventScroll: true })
  main.scrollIntoView()
})
