
package com.example.demo.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.demo.entity.Complaint;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    // ==========================================
    // CITIZEN COMPLAINT METHODS
    // ==========================================

    List<Complaint> findByCitizenEmail(String email);

    long countByCitizenEmail(String email);

    long countByCitizenEmailAndStatus(String email, String status);

    Optional<Complaint> findByIdAndCitizenEmail(Long id, String email);


    // ==========================================
    // ADMIN COMPLAINT STATISTICS
    // ==========================================

    long countByStatus(String status);

    List<Complaint> findTop5ByOrderByCreatedAtDesc();


    // ==========================================
    // MONTHLY COMPLAINT ANALYTICS
    // ==========================================

    @Query("""
            SELECT FUNCTION('MONTH', c.createdAt), COUNT(c)
            FROM Complaint c
            WHERE FUNCTION('YEAR', c.createdAt) = :year
            GROUP BY FUNCTION('MONTH', c.createdAt)
            ORDER BY FUNCTION('MONTH', c.createdAt)
            """)
    List<Object[]> getMonthlyComplaintCounts(
            @Param("year") int year);


    // ==========================================
    // DEPARTMENT-WISE COMPLAINT ANALYTICS
    // ==========================================

    @Query("""
            SELECT c.department, COUNT(c)
            FROM Complaint c
            GROUP BY c.department
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> getDepartmentComplaintCounts();


    // ==========================================
    // STATUS-WISE ANALYTICS
    // ==========================================

    @Query("""
            SELECT c.status, COUNT(c)
            FROM Complaint c
            GROUP BY c.status
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> getStatusComplaintCounts();


    // ==========================================
    // PRIORITY-WISE ANALYTICS
    // ==========================================

    @Query("""
            SELECT c.priority, COUNT(c)
            FROM Complaint c
            GROUP BY c.priority
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> getPriorityComplaintCounts();


    // ==========================================
    // DEPARTMENT PERFORMANCE ANALYTICS
    // TOTAL AND RESOLVED COMPLAINTS
    // ==========================================

    @Query("""
            SELECT
                c.department,
                COUNT(c),
                SUM(CASE WHEN c.status = 'RESOLVED'
                    THEN 1 ELSE 0 END)
            FROM Complaint c
            GROUP BY c.department
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> getDepartmentResolutionStatistics();


    // ==========================================
    // DATE-RANGE COMPLAINT STATISTICS
    // ==========================================

    @Query("""
            SELECT COUNT(c)
            FROM Complaint c
            WHERE c.createdAt >= :startDate
            AND c.createdAt < :endDate
            """)
    long countComplaintsBetweenDates(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);


    // ==========================================
    // DATE-RANGE STATUS ANALYTICS
    // ==========================================

    @Query("""
            SELECT c.status, COUNT(c)
            FROM Complaint c
            WHERE c.createdAt >= :startDate
            AND c.createdAt < :endDate
            GROUP BY c.status
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> getStatusCountsBetweenDates(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);


    // ==========================================
    // DATE-RANGE PRIORITY ANALYTICS
    // ==========================================

    @Query("""
            SELECT c.priority, COUNT(c)
            FROM Complaint c
            WHERE c.createdAt >= :startDate
            AND c.createdAt < :endDate
            GROUP BY c.priority
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> getPriorityCountsBetweenDates(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);


    // ==========================================
    // DATE-RANGE DEPARTMENT ANALYTICS
    // ==========================================

    @Query("""
            SELECT
                c.department,
                COUNT(c),
                SUM(CASE WHEN c.status = 'RESOLVED'
                    THEN 1 ELSE 0 END)
            FROM Complaint c
            WHERE c.createdAt >= :startDate
            AND c.createdAt < :endDate
            GROUP BY c.department
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> getDepartmentStatisticsBetweenDates(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

}
