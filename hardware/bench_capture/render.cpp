// SnoreStop: capture-only bench sketch for Bela. No ANC actuation.
// Not yet compiled or tested on physical Bela hardware. Keep amplifier disconnected.
#include <Bela.h>
#include <libraries/Scope/Scope.h>
static Scope scope;
bool setup(BelaContext* context, void*) {
    if (context->audioInChannels != 2 || context->audioOutChannels < 1)
        return false;
    scope.setup(2, context->audioSampleRate);
    return true;
}
void render(BelaContext* context, void*) {
    for (unsigned int n = 0; n < context->audioFrames; ++n) {
        const float reference = audioRead(context, n, 0);
        const float error = audioRead(context, n, 1);
        // Hard-coded mute; never route either microphone to an output.
        for (unsigned int ch = 0; ch < context->audioOutChannels; ++ch)
            audioWrite(context, n, ch, 0.0f);
        scope.log(reference, error);
    }
}
void cleanup(BelaContext*, void*) {}
