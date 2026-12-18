package com.example.demo.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.example.demo.entity.Department;
import com.example.demo.service.DepartmentService;

@RestController
@RequestMapping("/api/admin/departments")
@PreAuthorize("hasRole('ADMIN')")
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    // ==========================================
    // GET ALL DEPARTMENTS
    // ==========================================

    @GetMapping
    public ResponseEntity<?> getAllDepartments() {

        return ResponseEntity.ok(
                departmentService.getAllDepartments());
    }

    // ==========================================
    // GET ACTIVE DEPARTMENTS
    // ==========================================

    @GetMapping("/active")
    public ResponseEntity<?> getActiveDepartments() {

        return ResponseEntity.ok(
                departmentService.getActiveDepartments());
    }

    // ==========================================
    // GET DEPARTMENT BY ID
    // ==========================================

    @GetMapping("/{id}")
    public ResponseEntity<?> getDepartment(
            @PathVariable Long id) {

        try {

            return ResponseEntity.ok(
                    departmentService.getDepartmentById(id));

        } catch (RuntimeException e) {

            return ResponseEntity.notFound().build();
        }
    }

    // ==========================================
    // ADD DEPARTMENT
    // ==========================================

    @PostMapping
    public ResponseEntity<?> addDepartment(
            @RequestBody Department department) {

        try {

            Department savedDepartment =
                    departmentService.addDepartment(department);

            return ResponseEntity.ok(savedDepartment);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(errorResponse(e.getMessage()));
        }
    }

    // ==========================================
    // UPDATE DEPARTMENT
    // ==========================================

    @PutMapping("/{id}")
    public ResponseEntity<?> updateDepartment(
            @PathVariable Long id,
            @RequestBody Department department) {

        try {

            Department updatedDepartment =
                    departmentService.updateDepartment(id, department);

            return ResponseEntity.ok(updatedDepartment);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(errorResponse(e.getMessage()));

        } catch (RuntimeException e) {

            return ResponseEntity.notFound().build();
        }
    }

    // ==========================================
    // ACTIVATE / DEACTIVATE DEPARTMENT
    // ==========================================

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateDepartmentStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> request) {

        try {

            Boolean active = request.get("active");

            if (active == null) {

                return ResponseEntity.badRequest()
                        .body(errorResponse(
                                "Active status is required."));
            }

            Department updatedDepartment =
                    departmentService.updateDepartmentStatus(id, active);

            return ResponseEntity.ok(updatedDepartment);

        } catch (RuntimeException e) {

            return ResponseEntity.notFound().build();
        }
    }

    // ==========================================
    // DEPARTMENT STATISTICS
    // ==========================================

    @GetMapping("/statistics")
    public ResponseEntity<?> getDepartmentStatistics() {

        Map<String, Object> statistics = new LinkedHashMap<>();

        statistics.put(
                "totalDepartments",
                departmentService.getTotalDepartmentCount());

        statistics.put(
                "activeDepartments",
                departmentService.getActiveDepartmentCount());

        statistics.put(
                "inactiveDepartments",
                departmentService.getInactiveDepartmentCount());

        return ResponseEntity.ok(statistics);
    }

    // ==========================================
    // ERROR RESPONSE
    // ==========================================

    private Map<String, String> errorResponse(String message) {

        Map<String, String> response = new LinkedHashMap<>();

        response.put("message", message);

        return response;
    }
}