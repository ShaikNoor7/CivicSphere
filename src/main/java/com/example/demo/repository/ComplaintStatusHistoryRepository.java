
package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.example.demo.entity.ComplaintStatusHistory;

@Repository
public interface ComplaintStatusHistoryRepository
        extends JpaRepository<ComplaintStatusHistory, Long> {

    // ==========================================
    // FETCH COMPLAINT STATUS HISTORY
    // ==========================================

    List<ComplaintStatusHistory> findByComplaintIdOrderByChangedAtAsc(
            Long complaintId);


    // ==========================================
    // AVERAGE RESOLUTION TIME IN SECONDS
    // FIRST RESOLVED ENTRY PER COMPLAINT
    // ==========================================

    @Query(value = """
            SELECT AVG(
                TIMESTAMPDIFF(
                    SECOND,
                    c.created_at,
                    h.changed_at
                )
            )
            FROM complaint_status_history h
            INNER JOIN complaints c
                ON c.id = h.complaint_id
            WHERE h.status = 'RESOLVED'
            AND NOT EXISTS (
                SELECT 1
                FROM complaint_status_history h2
                WHERE h2.complaint_id = h.complaint_id
                AND h2.status = 'RESOLVED'
                AND h2.changed_at < h.changed_at
            )
            """, nativeQuery = true)
    Double getAverageResolutionTimeInSeconds();


    // ==========================================
    // TOTAL RESOLVED COMPLAINTS
    // ==========================================

    @Query(value = """
            SELECT COUNT(DISTINCT complaint_id)
            FROM complaint_status_history
            WHERE status = 'RESOLVED'
            """, nativeQuery = true)
    long countResolvedComplaintsFromHistory();


    // ==========================================
    // DEPARTMENT-WISE RESOLUTION TIME
    // ==========================================

    @Query(value = """
            SELECT
                c.department,
                AVG(
                    TIMESTAMPDIFF(
                        SECOND,
                        c.created_at,
                        h.changed_at
                    )
                ) AS average_seconds
            FROM complaint_status_history h
            INNER JOIN complaints c
                ON c.id = h.complaint_id
            WHERE h.status = 'RESOLVED'
            AND NOT EXISTS (
                SELECT 1
                FROM complaint_status_history h2
                WHERE h2.complaint_id = h.complaint_id
                AND h2.status = 'RESOLVED'
                AND h2.changed_at < h.changed_at
            )
            GROUP BY c.department
            ORDER BY c.department
            """, nativeQuery = true)
    List<Object[]> getDepartmentAverageResolutionTime();

}
