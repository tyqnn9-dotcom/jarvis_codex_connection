#include "robot_audio.h"
#include <math.h>
#include <string.h>

static const double tau = 6.283185307179586;

void DuoRobotAudioInit(DuoRobotAudio *effect, double sampleRate) {
    memset(effect, 0, sizeof(*effect));
    effect->shortDelay = (size_t)fmin(sampleRate * .013, DUO_DELAY_LENGTH - 1);
    effect->longDelay = (size_t)fmin(sampleRate * .028, DUO_DELAY_LENGTH - 1);
    effect->highCoefficient = (float)exp(-tau * 95 / sampleRate);
    effect->lowCoefficient = (float)(1 - exp(-tau * 3550 / sampleRate));
    effect->phaseStep = tau * 67 / sampleRate;
}

void DuoRobotAudioProcess(DuoRobotAudio *effect, const float *input, int16_t *output, size_t count) {
    for (size_t i = 0; i < count; i++) {
        // Keep the unmodulated voice audible. Mix in a carrier and two short,
        // alternating-polarity reflections for the sound of a metal enclosure.
        float dry = input[i];
        effect->highPass = effect->highCoefficient * (effect->highPass + dry - effect->previous);
        effect->previous = dry;
        effect->lowPass += effect->lowCoefficient * (effect->highPass - effect->lowPass);
        float carrier = (float)(sin(effect->phase) + .20 * sin(2 * effect->phase));
        effect->phase += effect->phaseStep;
        if (effect->phase >= tau) effect->phase -= tau;

        size_t pos = effect->cursor;
        float early = effect->delay[(pos + DUO_DELAY_LENGTH - effect->shortDelay) % DUO_DELAY_LENGTH];
        float late = effect->delay[(pos + DUO_DELAY_LENGTH - effect->longDelay) % DUO_DELAY_LENGTH];
        effect->delay[pos] = effect->lowPass;
        effect->cursor = (pos + 1) % DUO_DELAY_LENGTH;

        float mixed = .72f * dry + .34f * effect->lowPass * carrier + .24f * early - .13f * late;
        float limited = tanhf(1.55f * mixed) * .93f;
        output[i] = (int16_t)(limited * 32767);
    }
}
