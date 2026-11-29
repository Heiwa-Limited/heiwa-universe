#import "HeiwaSourceTextRun.h"
#import <React/RCTFabricComponentsPlugins.h>
#import "HeiwaSourceTextRunComponentDescriptor.h"
#import <react/renderer/components/HeiwaSourceTextSpec/Props.h>
#import <react/renderer/components/HeiwaSourceTextSpec/RCTComponentViewHelpers.h>

using namespace facebook::react;

@interface HeiwaSourceTextRun () <RCTT3SourceTextRunViewProtocol>

@end

@implementation HeiwaSourceTextRun {
  NSString *_text;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider {
  return concreteComponentDescriptorProvider<
      HeiwaSourceTextRunComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame {
  if (self = [super initWithFrame:frame]) {
    static const auto defaultProps =
        std::make_shared<const HeiwaSourceTextRunProps>();
    _props = defaultProps;
  }
  return self;
}

- (void)updateProps:(Props::Shared const &)props
           oldProps:(Props::Shared const &)oldProps {
  const auto &oldViewProps =
      *std::static_pointer_cast<HeiwaSourceTextRunProps const>(_props);
  const auto &newViewProps =
      *std::static_pointer_cast<HeiwaSourceTextRunProps const>(props);

  if (newViewProps.text != oldViewProps.text) {
    NSString *text = [NSString stringWithUTF8String:newViewProps.text.c_str()];
    _text = text;
  }

  [super updateProps:props oldProps:oldProps];
}

+ (BOOL)shouldBeRecycled {
  return NO;
}

Class<RCTComponentViewProtocol> HeiwaSourceTextRunCls(void) {
  return HeiwaSourceTextRun.class;
}

@end
