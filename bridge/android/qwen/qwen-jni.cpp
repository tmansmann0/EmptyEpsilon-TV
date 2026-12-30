#include <jni.h>
#include "qwen.h"
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

namespace {
struct UtfString {
    JNIEnv *env;
    jstring str;
    const char *value;
    UtfString(JNIEnv *env, jstring str) : env(env), str(str), value(env->GetStringUTFChars(str, nullptr)) {}
    ~UtfString() { if (value) env->ReleaseStringUTFChars(str, value); }
};

struct Request {
    JavaVM *vm;
    jobject signal;
    jmethodID cancelled;
};

bool cancelled(void *context) {
    auto *request = static_cast<Request *>(context);
    JNIEnv *env = nullptr;
    bool attached = request->vm->GetEnv(reinterpret_cast<void **>(&env), JNI_VERSION_1_6) != JNI_OK;
    if (attached && request->vm->AttachCurrentThread(&env, nullptr) != JNI_OK) return true;
    const bool result = env->CallBooleanMethod(request->signal, request->cancelled) != JNI_FALSE;
    if (attached) request->vm->DetachCurrentThread();
    return result;
}

void put(std::vector<uint8_t> &wav, size_t at, uint32_t value, unsigned size = 4) {
    for (unsigned i = 0; i < size; ++i) wav[at + i] = static_cast<uint8_t>(value >> (8 * i));
}
}

extern "C" JNIEXPORT jlong JNICALL
Java_tv_emptyepsilon_android_QwenVoice_load(JNIEnv *env, jclass, jstring talker, jstring codec) {
    UtfString model(env, talker), tokenizer(env, codec);
    if (!model.value || !tokenizer.value) return 0;
    qt_init_params params;
    qt_init_default_params(&params);
    params.talker_path = model.value;
    params.codec_path = tokenizer.value;
    params.device = "CPU";
    return reinterpret_cast<jlong>(qt_init(&params));
}

extern "C" JNIEXPORT void JNICALL
Java_tv_emptyepsilon_android_QwenVoice_release(JNIEnv *, jclass, jlong handle) {
    qt_free(reinterpret_cast<qt_context *>(handle));
}

extern "C" JNIEXPORT jbyteArray JNICALL
Java_tv_emptyepsilon_android_QwenVoice_generate(JNIEnv *env, jclass, jlong handle, jstring speaker,
                                               jbyteArray text, jint tokens, jobject signal) {
    UtfString voice(env, speaker);
    const jsize size = env->GetArrayLength(text);
    std::vector<char> utf8(size + 1, 0);
    env->GetByteArrayRegion(text, 0, size, reinterpret_cast<jbyte *>(utf8.data()));
    jclass type = env->GetObjectClass(signal);
    jmethodID method = env->GetMethodID(type, "isCanceled", "()Z");
    if (!voice.value || !method || env->ExceptionCheck()) return nullptr;
    JavaVM *vm = nullptr;
    if (env->GetJavaVM(&vm) != JNI_OK) return nullptr;
    Request request{vm, env->NewGlobalRef(signal), method};
    if (!request.signal) return nullptr;
    qt_tts_params params;
    qt_tts_default_params(&params);
    params.text = utf8.data();
    params.speaker = voice.value;
    params.lang = "English";
    params.max_new_tokens = tokens;
    params.cancel = cancelled;
    params.cancel_user_data = &request;
    qt_audio audio{};
    const auto result = qt_synthesize(reinterpret_cast<qt_context *>(handle), &params, &audio);
    env->DeleteGlobalRef(request.signal);
    if (result != QT_STATUS_OK || !audio.samples || audio.n_samples <= 0 || audio.n_samples > 24000 * 95 ||
            audio.channels != 1 || audio.sample_rate != 24000) {
        qt_audio_free(&audio);
        return nullptr;
    }
    std::vector<uint8_t> wav(44 + 2 * audio.n_samples);
    std::memcpy(wav.data(), "RIFF", 4);
    put(wav, 4, wav.size() - 8);
    std::memcpy(wav.data() + 8, "WAVEfmt ", 8);
    put(wav, 16, 16);
    put(wav, 20, 1, 2);
    put(wav, 22, 1, 2);
    put(wav, 24, 24000);
    put(wav, 28, 48000);
    put(wav, 32, 2, 2);
    put(wav, 34, 16, 2);
    std::memcpy(wav.data() + 36, "data", 4);
    put(wav, 40, wav.size() - 44);
    for (size_t i = 0; i < static_cast<size_t>(audio.n_samples); ++i) {
        float sample = audio.samples[i];
        int pcm = std::isfinite(sample) ? std::lround(std::clamp(sample, -1.0f, 1.0f) * 32767) : 0;
        put(wav, 44 + i * 2, static_cast<uint16_t>(pcm), 2);
    }
    qt_audio_free(&audio);
    jbyteArray output = env->NewByteArray(static_cast<jsize>(wav.size()));
    if (output) env->SetByteArrayRegion(output, 0, wav.size(), reinterpret_cast<const jbyte *>(wav.data()));
    return output;
}
