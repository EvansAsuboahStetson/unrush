# Run only against a generated solo iOS project before pod install.
require 'xcodeproj'
require 'fileutils'
project = Xcodeproj::Project.open('ios/Unrush.xcodeproj')
host = project.targets.find { |t| t.name == 'Unrush' }
abort 'Expected a generated production project' unless host && host.build_configurations.all? { |c| c.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] == 'com.unrush.app' }
abort 'Widget already added' if project.targets.any? { |t| t.name == 'Lake' }
group = 'group.com.unrush.app.lake'
FileUtils.mkdir_p('ios/Lake')
FileUtils.cp('widget/Lake.swift','ios/Lake/')
FileUtils.cp('assets/dream-lake.jpg','ios/Lake/')
plist = Xcodeproj::Plist
entitlements = {'com.apple.security.application-groups'=>[group]}
plist.write_to_path(entitlements,'ios/Lake/Lake.entitlements')
path = 'ios/Unrush/Unrush.entitlements'
plist.write_to_path(plist.read_from_path(path).merge(entitlements),path)
path = 'ios/Unrush/Info.plist'
plist.write_to_path(plist.read_from_path(path).merge('LakeGroup'=>group),path)
plist.write_to_path({'NSExtension'=>{'NSExtensionPointIdentifier'=>'com.apple.widgetkit-extension'},
  'LakeGroup'=>group,'CFBundleDisplayName'=>'Unrush Lake'},'ios/Lake/Info.plist')
target = project.new_target(:app_extension,'Lake',:ios,'17.0')
files = project.new_group('Lake','Lake')
target.source_build_phase.add_file_reference(files.new_file('Lake.swift'))
target.resources_build_phase.add_file_reference(files.new_file('dream-lake.jpg'))
target.build_configurations.each do |cfg|
  cfg.build_settings.merge!('CODE_SIGN_ENTITLEMENTS'=>'Lake/Lake.entitlements','APPLICATION_EXTENSION_API_ONLY'=>'YES',
    'PRODUCT_BUNDLE_IDENTIFIER'=>'com.unrush.app.lake','GENERATE_INFOPLIST_FILE'=>'YES',
    'INFOPLIST_FILE'=>'Lake/Info.plist','TARGETED_DEVICE_FAMILY'=>'1','CURRENT_PROJECT_VERSION'=>'1',
    'MARKETING_VERSION'=>'1.0.0','SWIFT_VERSION'=>'5.0','PRODUCT_NAME'=>'Lake','SKIP_INSTALL'=>'YES')
end
host.add_dependency(target)
embed = host.new_copy_files_build_phase('Embed Lake')
embed.dst_subfolder_spec = '13'
embed.add_file_reference(target.product_reference).settings = {'ATTRIBUTES'=>['RemoveHeadersOnCopy']}
project.save
