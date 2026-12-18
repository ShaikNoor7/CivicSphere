
package com.example.demo.service;

import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.example.demo.dto.RegistrationRequest;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.ProfileUpdateRequest;

import com.example.demo.entity.Citizen;
import com.example.demo.repository.CitizenRepository;

@Service
public class CitizenService {

    private final CitizenRepository citizenRepository;

    private final BCryptPasswordEncoder passwordEncoder;

    public CitizenService(CitizenRepository citizenRepository) {

        this.citizenRepository = citizenRepository;

        this.passwordEncoder = new BCryptPasswordEncoder();

    }

    // =====================================
    // CITIZEN REGISTRATION
    // =====================================

    public String registerCitizen(RegistrationRequest request) {

        if (!request.getPassword().equals(request.getConfirmPassword())) {

            throw new IllegalArgumentException(
                    "Passwords do not match!"
            );

        }

        if (citizenRepository.existsByEmail(request.getEmail())) {

            throw new IllegalArgumentException(
                    "Email already registered!"
            );

        }

        if (citizenRepository.existsByMobile(request.getMobile())) {

            throw new IllegalArgumentException(
                    "Mobile number already registered!"
            );

        }

        Citizen citizen = new Citizen();

        citizen.setFullName(request.getFullName());

        citizen.setEmail(request.getEmail());

        citizen.setMobile(request.getMobile());

        String encryptedPassword =
                passwordEncoder.encode(request.getPassword());

        citizen.setPasswordHash(encryptedPassword);

        citizen.setAddress(request.getAddress());

        citizen.setCity(request.getCity());

        citizen.setPincode(request.getPincode());

        citizen.setRole("CITIZEN");

        citizenRepository.save(citizen);

        return "Citizen registered successfully!";

    }

    // =====================================
    // CITIZEN LOGIN
    // =====================================

    public String loginCitizen(LoginRequest request) {

        Optional<Citizen> optionalCitizen =
                citizenRepository.findByEmail(request.getEmail());

        if (optionalCitizen.isEmpty()) {

            throw new IllegalArgumentException(
                    "Invalid email or password!"
            );

        }

        Citizen citizen = optionalCitizen.get();

        boolean passwordMatches = passwordEncoder.matches(
                request.getPassword(),
                citizen.getPasswordHash()
        );

        if (!passwordMatches) {

            throw new IllegalArgumentException(
                    "Invalid email or password!"
            );

        }

        return "Login successful!";

    }

    // =====================================
    // GET CITIZEN PROFILE
    // =====================================

    public Map<String, String> getCitizenProfile(String email) {

        Citizen citizen = citizenRepository.findByEmail(email)

                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Citizen profile not found!"
                        )
                );

        return Map.of(
                "id", String.valueOf(citizen.getId()),
                "fullName", citizen.getFullName(),
                "email", citizen.getEmail(),
                "mobile", citizen.getMobile(),
                "address", citizen.getAddress(),
                "city", citizen.getCity(),
                "pincode", citizen.getPincode(),
                "role", citizen.getRole()
        );

    }

    // =====================================
    // UPDATE CITIZEN PROFILE
    // =====================================

    @Transactional
    public String updateCitizenProfile(
            String email,
            ProfileUpdateRequest request) {

        // Find logged-in citizen

        Citizen citizen = citizenRepository.findByEmail(email)

                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Citizen profile not found!"
                        )
                );

        // Get and trim input values

        String fullName = request.getFullName() == null
                ? ""
                : request.getFullName().trim();

        String mobile = request.getMobile() == null
                ? ""
                : request.getMobile().trim();

        String address = request.getAddress() == null
                ? ""
                : request.getAddress().trim();

        String city = request.getCity() == null
                ? ""
                : request.getCity().trim();

        String pincode = request.getPincode() == null
                ? ""
                : request.getPincode().trim();

        // =====================================
        // VALIDATE FULL NAME
        // =====================================

        if (fullName.isEmpty() || fullName.length() > 80) {

            throw new IllegalArgumentException(
                    "Enter a valid full name (maximum 80 characters)."
            );

        }

        // =====================================
        // VALIDATE MOBILE NUMBER
        // =====================================

        if (!mobile.matches("[6-9][0-9]{9}")) {

            throw new IllegalArgumentException(
                    "Enter a valid 10-digit mobile number."
            );

        }

        // =====================================
        // CHECK DUPLICATE MOBILE NUMBER
        // =====================================

        if (citizenRepository.existsByMobile(mobile)
                && !citizen.getMobile().equals(mobile)) {

            throw new IllegalArgumentException(
                    "This mobile number is already registered."
            );

        }

        // =====================================
        // VALIDATE ADDRESS
        // =====================================

        if (address.isEmpty() || address.length() > 250) {

            throw new IllegalArgumentException(
                    "Enter a valid address (maximum 250 characters)."
            );

        }

        // =====================================
        // VALIDATE CITY
        // =====================================

        if (city.isEmpty() || city.length() > 60) {

            throw new IllegalArgumentException(
                    "Enter a valid city name (maximum 60 characters)."
            );

        }

        // =====================================
        // VALIDATE PIN CODE
        // =====================================

        if (!pincode.matches("[0-9]{6}")) {

            throw new IllegalArgumentException(
                    "Enter a valid 6-digit PIN code."
            );

        }

        // =====================================
        // UPDATE PERMITTED FIELDS ONLY
        // =====================================

        citizen.setFullName(fullName);

        citizen.setMobile(mobile);

        citizen.setAddress(address);

        citizen.setCity(city);

        citizen.setPincode(pincode);

        citizenRepository.save(citizen);

        return "Profile updated successfully!";

    }

}
