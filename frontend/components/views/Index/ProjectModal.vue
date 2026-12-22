<!-- Details of a project, in the modal of the site (ModalDialog, flush): it grows from its card.
The photo to the edges on the left; on the right its name, its text, its tools and the link -->
<template>
    <ModalDialog :show="!!project" :title="project?.name || ''" :active-button="activeButton" flush @close="emit('close')">
        <article v-if="project" class="project-modal" :class="{ 'is-wide': ratio > 2 }" :style="{ '--ratio': ratio }">
            <div class="project-modal__media">
                <AppImage :src="project.img || '/images/default_image.webp'" :alt="project.name" @load="readRatio" />
                <span class="project-modal__code eyebrow">{{ padIndex(index, 'PR') }}</span>
            </div>

            <div class="project-modal__body">
                <header class="project-modal__head">
                    <p class="eyebrow">{{ t('projectsLabel') }}</p>
                    <h3 class="project-modal__name text-display-m">{{ project.name }}</h3>
                </header>

                <p v-if="project.short" class="project-modal__text text-body-l">{{ project.short }}</p>

                <!-- Details: one line each, its name above it -->
                <dl class="project-modal__facts">
                    <div v-if="project.skills?.length" class="project-modal__fact">
                        <dt class="text-label">{{ t('projectTools') }}</dt>
                        <dd>
                            <ul class="project-modal__tools text-label">
                                <li v-for="skill in project.skills" :key="skill">{{ t(skill) }}</li>
                            </ul>
                        </dd>
                    </div>
                </dl>

                <HeroButton v-if="project.link" class="project-modal__link" primary :href="project.link" :label="t('viewMore')" iconClass="fas fa-external-link-alt"
                    :title="`${t('viewMore')} - ${project.name}`" target="_blank" rel="noopener noreferrer" />
            </div>
        </article>
    </ModalDialog>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { ref } from 'vue'
import { padIndex } from '@/utils/display'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import AppImage from '@/components/ui/Image/AppImage.vue'
import ModalDialog from '@/components/ui/Modal/ModalDialog.vue'
import { useLang } from '@/composables/useLang'

const { getTranslation: t } = useLang()

defineProps({
    // Project shown (null: closed)
    project: { type: Object as PropType<Record<string, any>>, default: null },
    // Its place in the list (its code PR-01...)
    index: { type: Number, default: 0 },
    // Card that opened it: the modal grows from it and shrinks back into it
    activeButton: { type: Object as PropType<Record<string, any>>, default: null },
})
const emit = defineEmits(['close'])

// Proportions of the picture (width / height): its frame and the modal follow them (project-modal.css)
const ratio = ref(1.6)
const readRatio = (e: Event) => {
    const { naturalWidth, naturalHeight } = e.target as HTMLImageElement
    if (naturalWidth && naturalHeight) ratio.value = Math.round((naturalWidth / naturalHeight) * 1000) / 1000
}

</script>
