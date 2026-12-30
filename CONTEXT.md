# waves Settings and Feed Context

This glossary defines the user-facing concepts shared by waves’ feed, channels, and settings experiences.

## Preferences and feed

**Videos per channel**:
The number of recent uploads requested for each subscribed channel during a feed refresh.
_Avoid_: Feed limit, total video limit

**Default duration**:
The saved duration-filter value used when the Feed screen initializes.
_Avoid_: Maximum duration

**Maximum duration**:
The largest duration option available in the Feed duration filter.
_Avoid_: Default duration, video limit

**Maximum channels**:
The largest number of subscribed channels the user may maintain.
_Avoid_: Channel limit, video limit

**Subscribed channel**:
A YouTube channel saved by the user for inclusion in the chronological feed.
_Avoid_: Subscription, feed channel

## Status and navigation

**Device connectivity**:
Whether the device can reach the internet independently of waves’ YouTube API check.
_Avoid_: YouTube status, API availability

**YouTube API availability**:
Whether waves’ configured YouTube API request succeeds after device connectivity is confirmed.
_Avoid_: Device connectivity

**About**:
A separate destination linked from Settings, not a bottom-navigation tab. It presents the product story, the app version, and a link to the source repository.
_Avoid_: Settings content
