package com.example.demo.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.entity.Department;
import com.example.demo.repository.DepartmentRepository;

@Service
@Transactional
public class DepartmentService {

    private final DepartmentRepository departmentRepository;

    public DepartmentService(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    // ==========================================
    // GET ALL DEPARTMENTS
    // ==========================================

    public List<Department> getAllDepartments() {
        return departmentRepository.findAllByOrderByNameAsc();
    }

    // ==========================================
    // GET ACTIVE DEPARTMENTS
    // ==========================================

    public List<Department> getActiveDepartments() {
        return departmentRepository.findByActiveTrueOrderByNameAsc();
    }

    // ==========================================
    // GET DEPARTMENT BY ID
    // ==========================================

    public Department getDepartmentById(Long id) {

        return departmentRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Department not found."));
    }

    // ==========================================
    // ADD DEPARTMENT
    // ==========================================

    public Department addDepartment(Department department) {

        validateDepartment(department);

        String departmentName = department.getName().trim();

        // Check duplicate department names
        if (departmentRepository.existsByNameIgnoreCase(departmentName)) {
            throw new IllegalArgumentException(
                    "A department with this name already exists.");
        }

        department.setName(departmentName);

        normalizeOptionalFields(department);

        // New departments are active by default
        department.setActive(true);

        return departmentRepository.save(department);
    }

    // ==========================================
    // UPDATE DEPARTMENT
    // ==========================================

    public Department updateDepartment(
            Long id,
            Department updatedDepartment) {

        Department existing = getDepartmentById(id);

        validateDepartment(updatedDepartment);

        String newName = updatedDepartment.getName().trim();

        // Check duplicate name, excluding the current department
        departmentRepository.findByNameIgnoreCase(newName)
                .ifPresent(department -> {

                    if (!department.getId().equals(id)) {

                        throw new IllegalArgumentException(
                                "A department with this name already exists.");
                    }
                });

        existing.setName(newName);
        existing.setDescription(updatedDepartment.getDescription());
        existing.setHeadName(updatedDepartment.getHeadName());
        existing.setContactEmail(updatedDepartment.getContactEmail());
        existing.setContactNumber(updatedDepartment.getContactNumber());

        normalizeOptionalFields(existing);

        // Preserve the existing active/inactive status
        return departmentRepository.save(existing);
    }

    // ==========================================
    // ACTIVATE / DEACTIVATE DEPARTMENT
    // ==========================================

    public Department updateDepartmentStatus(Long id, boolean active) {

        Department department = getDepartmentById(id);

        department.setActive(active);

        return departmentRepository.save(department);
    }

    // ==========================================
    // DEPARTMENT STATISTICS
    // ==========================================

    public long getTotalDepartmentCount() {
        return departmentRepository.count();
    }

    public long getActiveDepartmentCount() {
        return departmentRepository.countByActiveTrue();
    }

    public long getInactiveDepartmentCount() {
        return departmentRepository.countByActiveFalse();
    }

    // ==========================================
    // VALIDATE DEPARTMENT
    // ==========================================

    private void validateDepartment(Department department) {

        if (department == null) {
            throw new IllegalArgumentException(
                    "Department details are required.");
        }

        // Department name
        if (department.getName() == null ||
                department.getName().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "Department name is required.");
        }

        if (department.getName().trim().length() > 100) {

            throw new IllegalArgumentException(
                    "Department name cannot exceed 100 characters.");
        }

        // Description
        if (department.getDescription() != null &&
                department.getDescription().length() > 500) {

            throw new IllegalArgumentException(
                    "Description cannot exceed 500 characters.");
        }

        // Department head
        if (department.getHeadName() != null &&
                department.getHeadName().trim().length() > 100) {

            throw new IllegalArgumentException(
                    "Department head name cannot exceed 100 characters.");
        }

        // Email
        if (department.getContactEmail() != null &&
                !department.getContactEmail().isBlank()) {

            String email = department.getContactEmail().trim();

            if (email.length() > 100 ||
                    !email.matches(
                            "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {

                throw new IllegalArgumentException(
                        "Please enter a valid department email address.");
            }
        }

        // Contact number
        if (department.getContactNumber() != null &&
                !department.getContactNumber().isBlank()) {

            String phone = department.getContactNumber().trim();

            if (phone.length() > 20 ||
                    !phone.matches("^[0-9+()\\- ]+$")) {

                throw new IllegalArgumentException(
                        "Please enter a valid department contact number.");
            }
        }
    }

    // ==========================================
    // NORMALIZE OPTIONAL FIELDS
    // ==========================================

    private void normalizeOptionalFields(Department department) {

        department.setDescription(
                normalizeText(department.getDescription()));

        department.setHeadName(
                normalizeText(department.getHeadName()));

        department.setContactEmail(
                normalizeText(department.getContactEmail()));

        department.setContactNumber(
                normalizeText(department.getContactNumber()));
    }

    private String normalizeText(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}