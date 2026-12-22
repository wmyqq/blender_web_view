"""Advisory metadata only; never open, resolve, or modify an image."""


def unpacked_relative_images(images):
    try:
        return sum(
            1 for image in images
            if image.library is None and image.source == 'FILE'
            and not image.use_multiview and image.packed_file is None
            and len(image.packed_files) == 0
            and image.filepath.startswith('//') and len(image.filepath) > 2
            and image.filepath[2] not in ('/', '\\')
        )
    except Exception:
        # Optional diagnostics must not reject an otherwise valid import.
        return 0
