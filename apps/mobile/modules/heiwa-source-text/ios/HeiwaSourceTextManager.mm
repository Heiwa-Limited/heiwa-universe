#import <React/RCTUIManager.h>
#import <React/RCTViewManager.h>

@interface HeiwaSourceTextManager : RCTViewManager
@end

@implementation HeiwaSourceTextManager

RCT_EXPORT_MODULE(HeiwaSourceText)

- (UIView *)view {
  return [[UIView alloc] init];
}

@end

@interface HeiwaSourceTextRunManager : RCTViewManager
@end

@implementation HeiwaSourceTextRunManager

RCT_EXPORT_MODULE(HeiwaSourceTextRun)

- (UIView *)view {
  return nil;
}

@end
