#ifndef DUO_ROBOT_AUDIO_H
#define DUO_ROBOT_AUDIO_H

#include <stddef.h>
#include <stdint.h>

#define DUO_DELAY_LENGTH 4096

typedef struct {
    float delay[DUO_DELAY_LENGTH];
    size_t cursor, shortDelay, longDelay;
    float previous, highPass, lowPass;
    float highCoefficient, lowCoefficient;
    double phase, phaseStep;
} DuoRobotAudio;

void DuoRobotAudioInit(DuoRobotAudio *effect, double sampleRate);
void DuoRobotAudioProcess(DuoRobotAudio *effect, const float *input, int16_t *output, size_t count);

#endif
