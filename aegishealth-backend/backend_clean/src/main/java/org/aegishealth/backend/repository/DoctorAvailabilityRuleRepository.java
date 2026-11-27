package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.DoctorAvailabilityRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface DoctorAvailabilityRuleRepository extends JpaRepository<DoctorAvailabilityRule, Long> {

    @Query("""
            select r from DoctorAvailabilityRule r
            where r.hospitalId = :hospitalId
              and r.active = true
              and (
                    (:doctorId is not null and r.doctorId = :doctorId)
                    or (:doctorId is null and r.doctorId is null
                        and lower(r.doctorName) = lower(:doctorName))
              )
              and r.startDateTime < :requestedEnd
              and r.endDateTime > :requestedStart
            order by r.startDateTime asc
            """)
    List<DoctorAvailabilityRule> findConflictingRules(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("doctorName") String doctorName,
            @Param("requestedStart") LocalDateTime requestedStart,
            @Param("requestedEnd") LocalDateTime requestedEnd
    );

    @Query("""
            select r from DoctorAvailabilityRule r
            where r.hospitalId = :hospitalId
              and r.active = true
              and (
                    (:doctorId is not null and r.doctorId = :doctorId)
                    or (:doctorId is null and r.doctorId is null
                        and lower(r.doctorName) = lower(:doctorName))
              )
              and r.startDateTime < :dayEnd
              and r.endDateTime > :dayStart
            order by r.startDateTime asc
            """)
    List<DoctorAvailabilityRule> findRulesForDoctorInDay(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("doctorName") String doctorName,
            @Param("dayStart") LocalDateTime dayStart,
            @Param("dayEnd") LocalDateTime dayEnd
    );

    List<DoctorAvailabilityRule> findByHospitalIdAndDoctorIdOrderByStartDateTimeAsc(
            String hospitalId,
            String doctorId
    );

    Optional<DoctorAvailabilityRule> findByIdAndHospitalIdAndDoctorId(
            Long id,
            String hospitalId,
            String doctorId
    );

    Optional<DoctorAvailabilityRule> findByHospitalIdAndDoctorIdAndRuleTypeAndStartDateTime(
            String hospitalId,
            String doctorId,
            DoctorAvailabilityRule.RuleType ruleType,
            LocalDateTime startDateTime
    );

    void deleteByHospitalIdAndDoctorIdAndRuleTypeAndStartDateTime(
            String hospitalId,
            String doctorId,
            DoctorAvailabilityRule.RuleType ruleType,
            LocalDateTime startDateTime
    );

    boolean existsByHospitalIdAndDoctorIdAndRuleTypeAndActiveTrueAndStartDateTimeGreaterThanEqualAndStartDateTimeLessThan(
            String hospitalId,
            String doctorId,
            DoctorAvailabilityRule.RuleType ruleType,
            LocalDateTime dayStart,
            LocalDateTime dayEnd
    );
}
