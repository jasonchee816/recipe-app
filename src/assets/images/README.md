# Image assets

`sprout-logo.webp` is the user-supplied Pngtree sprout image, copied unchanged from
`pngtree-green-sprout-with-two-leaves-vector-art-eco-friendly-plant-logo-png-image_22068347 (1).webp`.

It is currently used by the shared `AppLogo` component in the login header.
Android includes Fresco's `webpsupport` module, matching React Native's Fresco version,
for static WebP decoding with transparency. iOS uses the system ImageIO decoder.
Rebuild Android after changing the native decoder dependency; Metro bundling alone
does not verify image decoding on either device platform.
The supplied artwork has visible watermarks. Confirm usage rights and replace it
with a licensed, watermark-free original before release; no watermark removal
has been performed. Native launcher icons and splash screens are unchanged.
