<template>
    <!-- FAQ of the home page on a phone: a conversation. A subject, its questions on the right like messages ready to send; a touch opens one:
         the reply comes under it on the left, after three dots, and the one open before closes. The questions never change place. -->
    <div class="faq-chat">
        <div v-reveal="'meet-left'" class="faq-chat__line">
            <span class="faq-chat__me text-display-xs" aria-hidden="true">DC</span>
            <p class="faq-chat__bubble text-body">{{ t('faqChatHello') }}</p>
        </div>

        <div v-reveal="'meet-left'" class="faq-chat__subjects" role="group" :aria-label="t('faqChatHello')">
            <button v-for="group in groups" :key="group.id" type="button" class="faq-chat__subject" :class="{ 'is-current': group.id === subject }"
                :aria-pressed="group.id === subject" @click="choose(group.id)">
                <i :class="icons[group.id]" aria-hidden="true"></i>
                <span class="text-display-xs">{{ group.label }}</span>
            </button>
        </div>

        <div v-reveal="'meet-right'">
            <ol :key="subject" class="faq-chat__thread" :class="{ 'is-swift': swift }">
                <li v-for="(item, i) in items" :key="i" class="faq-chat__item" :class="{ 'is-sent': open === i, 'is-said': open === i && said }"
                    :style="{ '--rank': i }">
                    <h3 class="faq-chat__heading">
                        <button :id="`faq-chat-${i}`" type="button" class="faq-chat__question text-body" :aria-expanded="open === i"
                            :aria-controls="`faq-chat-${i}-a`" @click="toggle(i, $event)">{{ keepTogether(item.q) }}</button>
                    </h3>
                    <div :id="`faq-chat-${i}-a`" class="faq-chat__reply" role="region" :aria-labelledby="`faq-chat-${i}`">
                        <div class="faq-chat__line">
                            <span class="faq-chat__me text-display-xs" aria-hidden="true">DC</span>
                            <div class="faq-chat__bubble">
                                <span class="faq-chat__dots" aria-hidden="true"><i></i><i></i><i></i></span>
                                <div class="faq-chat__answer"><p class="text-body">{{ item.a }}</p></div>
                            </div>
                        </div>
                    </div>
                </li>
            </ol>
        </div>

        <div v-reveal class="faq-chat__end">
            <p class="text-body">{{ t('faqOther') }}</p>
            <HeroButton iconClass="fas fa-calendar-check" :label="t('cityBook')" :title="t('cityBookTitle')" :href="withTrailingSlash('/book')"
                @click.exact.prevent="navigateTo(withTrailingSlash('/book'))" />
        </div>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import { useLang } from '@/composables/useLang'
import { keepTogether } from '@/utils/display'
import { withTrailingSlash } from '@/utils/pathHelpers'

const props = defineProps({
    groups: { type: Array as PropType<{ id: string, label: string, items: { q: string, a: string }[] }[]>, required: true },
    // Icon of each subject
    icons: { type: Object as PropType<Record<string, string>>, default: () => ({}) },
})

const { getTranslation: t } = useLang()

// How long the three dots stay before the reply
const THINKING_MS = 650

// The first question of a subject is already answered: the visitor sees at once how it works
const subject = ref(props.groups[0]?.id ?? '')
const open = ref(0)
const said = ref(true)
const items = computed(() => props.groups.find(group => group.id === subject.value)?.items ?? [])

// An answer above the touched question closes at once: closing slowly, it would pull the question away from the finger
const swift = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const choose = (id: string) => {
    if (id === subject.value) return
    clearTimeout(timer)
    subject.value = id
    open.value = 0
    said.value = true
}

const toggle = async (index: number, event: MouseEvent) => {
    clearTimeout(timer)
    const question = event.currentTarget as HTMLElement
    const top = question.getBoundingClientRect().top
    swift.value = open.value >= 0 && open.value < index
    said.value = false
    open.value = open.value === index ? -1 : index
    if (open.value >= 0) timer = setTimeout(() => { said.value = true }, THINKING_MS)
    if (!swift.value) return
    // Put back under the finger in one go, before the browser draws
    await nextTick()
    window.scrollBy({ top: question.getBoundingClientRect().top - top, behavior: 'instant' })
}

onBeforeUnmount(() => {
    clearTimeout(timer)
})
</script>
