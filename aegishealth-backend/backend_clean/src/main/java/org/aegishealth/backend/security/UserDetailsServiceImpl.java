package org.aegishealth.backend.security;

import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;
    private final HospitalRepository hospitalRepository;

    public UserDetailsServiceImpl(UserRepository userRepository, HospitalRepository hospitalRepository) {
        this.userRepository = userRepository;
        this.hospitalRepository = hospitalRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
        boolean enabled = user.isActive();
        if (user.getRole() == Role.HOSPITAL) {
            String hospitalId = user.getAssociatedHospitalId();
            enabled = enabled
                    && hospitalId != null
                    && hospitalRepository.findById(hospitalId)
                            .filter(hospital -> "APPROVED".equalsIgnoreCase(hospital.getStatus()))
                            .filter(hospital -> hospital.getUser() != null
                                    && user.getId().equals(hospital.getUser().getId()))
                            .isPresent();
        }
        return new UserDetailsImpl(user, enabled);
    }
}
