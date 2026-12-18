package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.demo.entity.ComplaintImage;

@Repository
public interface ComplaintImageRepository
        extends JpaRepository<ComplaintImage, Long> {

    List<ComplaintImage> findByComplaintId(Long complaintId);

    Optional<ComplaintImage> findByIdAndComplaintId(
            Long imageId,
            Long complaintId
    );

    void deleteByComplaintId(Long complaintId);
}