package com.bank.banking_system.controller;

import com.bank.banking_system.model.Account;
import com.bank.banking_system.model.Beneficiary;
import com.bank.banking_system.model.User;
import com.bank.banking_system.repository.AccountRepository;
import com.bank.banking_system.repository.BeneficiaryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/beneficiaries")
public class BeneficiaryController {

    private final BeneficiaryRepository beneficiaryRepository;
    private final AccountRepository accountRepository;

    @Autowired
    public BeneficiaryController(BeneficiaryRepository beneficiaryRepository, AccountRepository accountRepository) {
        this.beneficiaryRepository = beneficiaryRepository;
        this.accountRepository = accountRepository;
    }

    @PostMapping("/add")
    public ResponseEntity<?> addBeneficiary(@RequestBody Map<String, String> request, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            String name = request.get("name");
            String accountNumber = request.get("accountNumber");

            if (accountNumber == null || accountNumber.trim().isEmpty()) {
                throw new RuntimeException("Account number is required");
            }

            // Check if account exists
            Account targetAccount = accountRepository.findByAccountNumber(accountNumber)
                    .orElseThrow(() -> new RuntimeException("Target account number does not exist in the database"));

            // Check if it is the user's own account
            if (targetAccount.getUser().getId().equals(user.getId())) {
                throw new RuntimeException("Cannot add your own account as a beneficiary");
            }

            // Check if already exists in beneficiary list
            if (beneficiaryRepository.existsByUserIdAndAccountNumber(user.getId(), accountNumber)) {
                throw new RuntimeException("Account is already in your beneficiary list");
            }

            // Use the target account user's full name if none provided
            String displayName = (name == null || name.trim().isEmpty()) ? targetAccount.getUser().getFullName() : name;

            Beneficiary beneficiary = new Beneficiary(displayName, accountNumber, false, user);
            Beneficiary saved = beneficiaryRepository.save(beneficiary);

            return new ResponseEntity<>(saved, HttpStatus.CREATED);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }

    @GetMapping("/list")
    public ResponseEntity<?> getBeneficiaries(@AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            List<Beneficiary> beneficiaries = beneficiaryRepository.findByUserId(user.getId());
            return new ResponseEntity<>(beneficiaries, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @PostMapping("/verify/{id}")
    public ResponseEntity<?> verifyBeneficiary(@PathVariable Long id, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            Beneficiary beneficiary = beneficiaryRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Beneficiary not found"));

            if (!beneficiary.getUser().getId().equals(user.getId())) {
                Map<String, String> response = new HashMap<>();
                response.put("error", "Access Denied: You do not own this contact.");
                return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
            }

            // Toggle verification for demo purposes
            beneficiary.setVerified(true);
            Beneficiary updated = beneficiaryRepository.save(beneficiary);
            return new ResponseEntity<>(updated, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<?> deleteBeneficiary(@PathVariable Long id, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            Beneficiary beneficiary = beneficiaryRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Beneficiary not found"));

            if (!beneficiary.getUser().getId().equals(user.getId())) {
                Map<String, String> response = new HashMap<>();
                response.put("error", "Access Denied: You do not own this contact.");
                return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
            }

            beneficiaryRepository.delete(beneficiary);
            Map<String, String> response = new HashMap<>();
            response.put("message", "Beneficiary removed successfully");
            return new ResponseEntity<>(response, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }
}
