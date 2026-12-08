#import <UIKit/UIKit.h>

@interface DuoDualCamera : NSObject
- (instancetype)initWithOwner:(UIViewController *)owner report:(void (^)(NSString *state))report;
- (void)startWithTitle:(NSString *)title detail:(NSString *)detail;
- (void)updateTitle:(NSString *)title detail:(NSString *)detail;
- (void)updateCoverImage:(NSString *)encoded;
- (void)stop;
@end
