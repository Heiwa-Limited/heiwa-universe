#pragma once

#include <react/renderer/components/HeiwaSourceTextSpec/EventEmitters.h>
#include <react/renderer/components/HeiwaSourceTextSpec/Props.h>
#include <react/renderer/components/HeiwaSourceTextSpec/States.h>
#include <react/renderer/components/view/ConcreteViewShadowNode.h>

namespace facebook::react {
extern const char HeiwaSourceTextRunComponentName[];

using HeiwaSourceTextRunShadowNode =
    ConcreteViewShadowNode<HeiwaSourceTextRunComponentName, HeiwaSourceTextRunProps,
                           HeiwaSourceTextRunEventEmitter, HeiwaSourceTextRunState>;
} // namespace facebook::react
