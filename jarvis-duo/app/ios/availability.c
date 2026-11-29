#include <stdint.h>

// Windows LLVM can build for iOS without shipping Darwin's compiler-rt.
// Keep Clang's availability checks working on the iOS 15 deployment target.
typedef struct {
    uint32_t platform;
    uint32_t version;
} DuoPlatformVersion;

extern _Bool _availability_version_check(uint32_t count, DuoPlatformVersion versions[]);

int32_t __isPlatformVersionAtLeast(uint32_t platform, uint32_t major, uint32_t minor, uint32_t patch) {
    DuoPlatformVersion version = {platform, (major << 16) | (minor << 8) | patch};
    return _availability_version_check(1, &version);
}
