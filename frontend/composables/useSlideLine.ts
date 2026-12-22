/*
 * A line of cards that slides under the finger on a phone (assets/css/components/slide-line.css), and the card on screen.
 *   const { current, follow } = useSlideLine(() => list.value.length)
 *   <ul class="slide-line" @scroll.passive="follow"> … </ul>
 *   <SlideMarks :count="list.length" :current="current" />
 */
import { ref } from 'vue'

export const useSlideLine = (count: () => number) => {
    const current = ref(0)
    // From how far the line has slid (the last card at the very end, where it cannot come to the left)
    const follow = (event: Event) => {
        const line = event.target as HTMLElement
        const room = line.scrollWidth - line.clientWidth
        if (room > 0) current.value = Math.round(line.scrollLeft / room * (count() - 1))
    }
    return { current, follow }
}
