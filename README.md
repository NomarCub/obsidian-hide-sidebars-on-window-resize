# Hide Sidebars on Window Resize

This is a plugin for [Obsidian](https://obsidian.md). It automatically hides the sidebars when the window gets too narrow and shows them when it gets wide again.
By default, it only reopens sidebars that it collapsed itself; this can be changed in the plugin settings.

You can change the minimum width for both the left and right sidebar.  
You can also choose independently whether the plugin manages each sidebar.

Optionally, use a custom left sidebar width below a separate window-width threshold.
For example, keep the normal sidebar above 2000 px, use a 400 px sidebar below 2000 px,
and hide it below 1400 px. This can help with two-pane navigators such as Notebook Navigator.
The original sidebar width is restored when the window widens, the option is disabled,
or the plugin is unloaded. This option is off by default and does not reopen collapsed sidebars.

## Related plugins

- [Sidebar Toggler](https://github.com/chrisgrieser/obsidian-sidebar-toggler)
  - > Finer control of the Obsidian sidebars. To be used with an external window manager.
- [Auto Hide](https://github.com/skelato1/obsidian-auto-hide)
  - > This plugin enables you to collapse (and expand) the sidebar easier.
- [Min Width](https://github.com/doitian/obsidian-min-width)
  - > sets the minimum width for the active pane

## Installation

Install through the official Obsidian Community site: [Obsidian Plugins - Hide Sidebars on Window Resize](https://community.obsidian.md/plugins/obsidian-hide-sidebars-when-narrow).

You can also install the plugin via the Community Plugins tab within the Obsidian app.

You can also install the plugin manually by copying a release to your `.obsidian/plugins/obsidian-hide-sidebars-when-narrow` folder.

## This plugin on other sites

[Obsidian Stats page](https://www.moritzjung.dev/obsidian-stats/plugins/obsidian-hide-sidebars-when-narrow/)  
[Obsidian Hub page](https://publish.obsidian.md/hub/02+-+Community+Expansions/02.05+All+Community+Expansions/Plugins/obsidian-hide-sidebars-when-narrow)

## Development

This plugin follows the structure of the [Obsidian Sample Plugin](https://github.com/obsidianmd/obsidian-sample-plugin), see further details there.  
Contributions are welcome.

## Credits

This is a fork of a currently unmaintained repo by [Michael Hanson](https://github.com/mybuddymichael) that you can find here: [original](https://github.com/mybuddymichael/obsidian-hide-sidebars-when-narrow).  
As a start, it merges [this pull request](https://github.com/mybuddymichael/obsidian-hide-sidebars-when-narrow/pull/5) which addresses [this issue](https://github.com/mybuddymichael/obsidian-hide-sidebars-when-narrow/issues/2).

Ignore limit based on direction, and current maintenance by [@NomarCub](https://github.com/NomarCub).

"Sidebars remain hidden option" by [@extracat](https://github.com/extracat)  
Zen Mode plugin fix by [@HerrChaos](https://github.com/HerrChaos)  
"Reopen manually collapsed sidebars option" by [@felesfeles](https://github.com/felesfeles)

If you like this plugin you can sponsor me here on GitHub: [![Sponsor NomarCub](https://img.shields.io/static/v1?label=Sponsor%20NomarCub&message=%E2%9D%A4&logo=GitHub&color=%23fe8e86)](https://github.com/sponsors/NomarCub), on Ko-fi here: <a href='https://ko-fi.com/nomarcub' target='_blank'><img height='26' style='border:0px;height:26px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=6' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>, or on PayPal here: [![Paypal](https://img.shields.io/badge/paypal-nomarcub-yellow?style=social&logo=paypal)](https://paypal.me/nomarcub).
