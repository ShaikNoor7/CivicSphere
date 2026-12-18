package com.example.demo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.Citizen;

public interface CitizenRepository extends JpaRepository<Citizen, Long> {

    boolean existsByEmail(String email);

    boolean existsByMobile(String mobile);
    
    Optional<Citizen> findByEmail(String email);

}
