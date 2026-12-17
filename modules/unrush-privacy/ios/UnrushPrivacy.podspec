Pod::Spec.new do |s|
  s.name = 'UnrushPrivacy'
  s.version = '1.0.0'
  s.summary = 'Unrush iOS local privacy boundary'
  s.homepage = 'https://example.invalid'
  s.license = { :type => 'Proprietary' }
  s.author = 'Unrush'
  s.platform = :ios, '17.0'
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
