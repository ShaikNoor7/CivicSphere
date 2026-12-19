package com.example.demo.service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;

@Service
public class ComplaintImageStorageService {

    private final Cloudinary cloudinary;

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;

    private static final int MAX_IMAGES = 5;

    public ComplaintImageStorageService(Cloudinary cloudinary) {
        this.cloudinary = cloudinary;
    }

    /*
     * Store images in Cloudinary.
     */
    public List<StoredImage> storeImages(List<MultipartFile> images)
            throws IOException {

        List<StoredImage> savedImages = new ArrayList<>();

        if (images == null || images.isEmpty()) {
            return savedImages;
        }

        if (images.size() > MAX_IMAGES) {
            throw new IllegalArgumentException(
                    "You can upload a maximum of 5 images.");
        }

        try {

            for (MultipartFile image : images) {

                if (image == null || image.isEmpty()) {
                    continue;
                }

                // Validate file size
                if (image.getSize() > MAX_FILE_SIZE) {
                    throw new IllegalArgumentException(
                            "Each image must be 5 MB or smaller.");
                }

                // Validate MIME type
                String contentType = image.getContentType();

                if (contentType == null ||
                        !(contentType.equals("image/jpeg") ||
                          contentType.equals("image/png") ||
                          contentType.equals("image/webp"))) {

                    throw new IllegalArgumentException(
                            "Only JPG, JPEG, PNG and WEBP images are allowed.");
                }

                // Validate actual image signature
                byte[] imageBytes = image.getBytes();

                validateImageSignature(imageBytes, contentType);

                // Generate unique Cloudinary public ID
                String publicId = UUID.randomUUID().toString();

                // Upload to Cloudinary
                Map<?, ?> result = cloudinary.uploader().upload(
                        imageBytes,
                        ObjectUtils.asMap(
                                "folder", "civicsphere/complaints",
                                "public_id", publicId,
                                "resource_type", "image",
                                "overwrite", false,
                                "unique_filename", false,
                                "use_filename", false
                        )
                );

                String imageUrl = (String) result.get("secure_url");

                String cloudinaryPublicId =
                        (String) result.get("public_id");

                if (imageUrl == null || cloudinaryPublicId == null) {
                    throw new IOException(
                            "Cloudinary did not return the image details.");
                }

                savedImages.add(
                        new StoredImage(imageUrl, cloudinaryPublicId)
                );
            }

            return savedImages;

        } catch (IOException | RuntimeException exception) {

            // Roll back already uploaded images if another upload fails
            for (StoredImage savedImage : savedImages) {

                try {
                    deleteImage(savedImage.getPublicId());
                } catch (IOException cleanupException) {
                    exception.addSuppressed(cleanupException);
                }
            }

            throw exception;
        }
    }

    /*
     * Delete an image from Cloudinary using its public ID.
     */
    public void deleteImage(String publicId) throws IOException {

        if (publicId == null || publicId.isBlank()) {
            throw new IllegalArgumentException(
                    "Invalid Cloudinary public ID.");
        }

        Map<?, ?> result = cloudinary.uploader().destroy(
                publicId,
                ObjectUtils.asMap(
                        "resource_type", "image",
                        "invalidate", true
                )
        );

        String deletionResult = (String) result.get("result");

        if (!"ok".equals(deletionResult) &&
                !"not found".equals(deletionResult)) {

            throw new IOException(
                    "Cloudinary image deletion failed.");
        }
    }

    /*
     * Validate actual image file signatures.
     */
    private void validateImageSignature(
            byte[] bytes,
            String contentType) {

        boolean valid = false;

        if (contentType.equals("image/jpeg")) {

            valid = bytes.length >= 3 &&
                    (bytes[0] & 0xFF) == 0xFF &&
                    (bytes[1] & 0xFF) == 0xD8 &&
                    (bytes[2] & 0xFF) == 0xFF;

        } else if (contentType.equals("image/png")) {

            byte[] signature = {
                    (byte) 0x89, 0x50, 0x4E, 0x47,
                    0x0D, 0x0A, 0x1A, 0x0A
            };

            valid = bytes.length >= 8;

            for (int i = 0; valid && i < 8; i++) {
                valid = bytes[i] == signature[i];
            }

        } else if (contentType.equals("image/webp")) {

            valid = bytes.length >= 12 &&
                    bytes[0] == 'R' &&
                    bytes[1] == 'I' &&
                    bytes[2] == 'F' &&
                    bytes[3] == 'F' &&
                    bytes[8] == 'W' &&
                    bytes[9] == 'E' &&
                    bytes[10] == 'B' &&
                    bytes[11] == 'P';
        }

        if (!valid) {
            throw new IllegalArgumentException(
                    "The uploaded file is not a valid image.");
        }
    }

    /*
     * Holds the uploaded image URL and Cloudinary public ID.
     */
    public static class StoredImage {

        private final String imageUrl;
        private final String publicId;

        public StoredImage(String imageUrl, String publicId) {
            this.imageUrl = imageUrl;
            this.publicId = publicId;
        }

        public String getImageUrl() {
            return imageUrl;
        }

        public String getPublicId() {
            return publicId;
        }
    }
}