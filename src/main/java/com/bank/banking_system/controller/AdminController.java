package com.bank.banking_system.controller;

import com.bank.banking_system.model.Account;
import com.bank.banking_system.model.Transaction;
import com.bank.banking_system.model.User;
import com.bank.banking_system.repository.AccountRepository;
import com.bank.banking_system.repository.TransactionRepository;
import com.bank.banking_system.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    @Autowired
    public AdminController(UserRepository userRepository, AccountRepository accountRepository, TransactionRepository transactionRepository) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getSystemStats(@AuthenticationPrincipal User adminUser) {
        // Double check authority
        if (adminUser == null || !adminUser.getRole().equals("ROLE_ADMIN")) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Access Denied: Admin authorization required.");
            return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
        }

        try {
            long totalUsers = userRepository.count();
            long totalAccounts = accountRepository.count();
            long totalTransactions = transactionRepository.count();

            List<Account> accounts = accountRepository.findAll();
            BigDecimal totalBalance = accounts.stream()
                    .map(Account::getBalance)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            Map<String, Object> stats = new HashMap<>();
            stats.put("totalUsers", totalUsers);
            stats.put("totalAccounts", totalAccounts);
            stats.put("totalTransactions", totalTransactions);
            stats.put("totalBalance", totalBalance);

            return new ResponseEntity<>(stats, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/transactions")
    public ResponseEntity<?> getAllTransactions(@AuthenticationPrincipal User adminUser) {
        if (adminUser == null || !adminUser.getRole().equals("ROLE_ADMIN")) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Access Denied: Admin authorization required.");
            return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
        }

        try {
            List<Transaction> transactions = transactionRepository.findAll();
            return new ResponseEntity<>(transactions, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers(@AuthenticationPrincipal User adminUser) {
        if (adminUser == null || !adminUser.getRole().equals("ROLE_ADMIN")) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Access Denied: Admin authorization required.");
            return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
        }

        try {
            List<User> users = userRepository.findAll();
            return new ResponseEntity<>(users, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
