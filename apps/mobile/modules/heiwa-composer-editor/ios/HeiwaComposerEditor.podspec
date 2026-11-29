Pod::Spec.new do |s|
  s.name           = 'HeiwaComposerEditor'
  s.version        = '1.0.0'
  s.summary        = 'Native attributed composer editor for Heiwa mobile.'
  s.description    = 'UIKit-backed rich text composer with atomic skill and file tokens.'
  s.author         = 'Heiwa Limited'
  s.homepage       = 'https://heiwa.ltd'
  s.platforms      = {
    :ios => '16.4',
  }
  s.source         = { :path => '.' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
