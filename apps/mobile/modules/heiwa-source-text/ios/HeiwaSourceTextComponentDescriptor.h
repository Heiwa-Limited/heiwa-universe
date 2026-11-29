#pragma once

#include "HeiwaSourceTextShadowNode.h"

#include <react/renderer/componentregistry/ComponentDescriptorProviderRegistry.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>

namespace facebook::react {
using HeiwaSourceTextComponentDescriptor =
    ConcreteComponentDescriptor<HeiwaSourceTextShadowNode>;

void HeiwaSourceTextSpec_registerComponentDescriptorsFromCodegen(
    std::shared_ptr<const ComponentDescriptorProviderRegistry> registry);
} // namespace facebook::react
