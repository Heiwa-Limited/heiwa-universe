#pragma once

#include "HeiwaSourceTextRunShadowNode.h"

#include <react/renderer/componentregistry/ComponentDescriptorProviderRegistry.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>

namespace facebook::react {
using HeiwaSourceTextRunComponentDescriptor =
    ConcreteComponentDescriptor<HeiwaSourceTextRunShadowNode>;

void HeiwaSourceTextRunSpec_registerComponentDescriptorsFromCodegen(
    std::shared_ptr<const ComponentDescriptorProviderRegistry> registry);
} // namespace facebook::react
