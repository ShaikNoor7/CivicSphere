package com.example.demo.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ComplaintImageStorageService {

    @Value("${app.upload.dir}")
    private String uploadDirectory;

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;

    public List<String> storeImages(List<MultipartFile> images)
            throws IOException {

        List<String> savedPaths = new ArrayList<>();

        if (images == null || images.isEmpty()) {
            return savedPaths;
        }

        if (images.size() > 5) {
            throw new IllegalArgumentException(
                    "You can upload a maximum of 5 images.");
        }

        Path uploadPath = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();

        Files.createDirectories(uploadPath);

        for (MultipartFile image : images) {

            if (image == null || image.isEmpty()) {
                continue;
            }

            if (image.getSize() > MAX_FILE_SIZE) {
                throw new IllegalArgumentException(
                        "Each image must be 5 MB or smaller.");
            }

            String contentType = image.getContentType();

            if (contentType == null ||
                    !(contentType.equals("image/jpeg") ||
                      contentType.equals("image/png") ||
                      contentType.equals("image/webp"))) {

                throw new IllegalArgumentException(
                        "Only JPG, JPEG, PNG and WEBP images are allowed.");
            }

            String extension;

            if (contentType.equals("image/jpeg")) {
                extension = ".jpg";
            } else if (contentType.equals("image/png")) {
                extension = ".png";
            } else {
                extension = ".webp";
            }

            validateImageSignature(image, contentType);

            String fileName = UUID.randomUUID() + extension;

            Path destination = uploadPath.resolve(fileName).normalize();

            if (!destination.startsWith(uploadPath)) {
                throw new IllegalArgumentException(
                        "Invalid file path.");
            }

            try (InputStream inputStream = image.getInputStream()) {
                Files.copy(inputStream, destination);
            }

            savedPaths.add(uploadDirectory + "/" + fileName);
        }

        return savedPaths;
    }

    // Securely delete an uploaded complaint image
    public void deleteImage(String imagePath) throws IOException {

        if (imagePath == null || imagePath.isBlank()) {
            throw new IllegalArgumentException(
                    "Invalid image path.");
        }

        Path uploadRoot = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();

        Path imageFile = Paths.get(imagePath)
                .toAbsolutePath()
                .normalize();

        if (!imageFile.startsWith(uploadRoot)) {
            throw new IllegalArgumentException(
                    "Image is outside the upload directory.");
        }

        if (!Files.exists(imageFile)) {
            return;
        }

        // Resolve symbolic links before deletion checks
        Path realUploadRoot = uploadRoot.toRealPath();
        Path realImageFile = imageFile.toRealPath();

        if (!realImageFile.startsWith(realUploadRoot)) {
            throw new IllegalArgumentException(
                    "Invalid image location.");
        }

        if (!Files.isRegularFile(realImageFile)) {
            throw new IllegalArgumentException(
                    "The specified image is not a regular file.");
        }

        Files.deleteIfExists(imageFile);
    }

    private void validateImageSignature(
            MultipartFile image,
            String contentType) throws IOException {

        byte[] bytes = image.getBytes();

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
}