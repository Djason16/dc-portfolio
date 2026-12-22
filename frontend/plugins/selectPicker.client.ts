/*
 * Open list of a select drawn by the site (assets/css/components/select-picker.css): Escape and a press outside close the list alone.
 * The browser closes it by itself; the event only stops here, so the modal or the edited cell around it stays open.
 */
export default defineNuxtPlugin(() => {
    if (!CSS.supports('appearance', 'base-select') || !CSS.supports('selector(select:open)')) return
    const openList = () => document.querySelector('select:open')
    window.addEventListener('keydown', event => {
        if (event.key === 'Escape' && openList()) event.stopPropagation()
    }, true)
    window.addEventListener('pointerdown', event => {
        const list = openList()
        if (list && !event.composedPath().includes(list)) event.stopPropagation()
    }, true)
})
