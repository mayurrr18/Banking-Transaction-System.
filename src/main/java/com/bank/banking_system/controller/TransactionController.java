package com.bank.banking_system.controller;

import com.bank.banking_system.model.Account;
import com.bank.banking_system.model.Transaction;
import com.bank.banking_system.model.User;
import com.bank.banking_system.service.AccountService;
import com.bank.banking_system.service.TransactionService;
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
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;
    private final AccountService accountService;

    @Autowired
    public TransactionController(TransactionService transactionService, AccountService accountService) {
        this.transactionService = transactionService;
        this.accountService = accountService;
    }

    @PostMapping("/deposit")
    public ResponseEntity<?> deposit(@RequestBody Map<String, Object> request, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access. Please log in first.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            String accountNumber = (String) request.get("accountNumber");
            BigDecimal amount = new BigDecimal(request.get("amount").toString());
            String description = (String) request.get("description");

            Account account = accountService.getAccountByNumber(accountNumber);
            if (!account.getUser().getId().equals(user.getId())) {
                Map<String, String> response = new HashMap<>();
                response.put("error", "Access Denied: You cannot deposit into an account you do not own.");
                return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
            }

            Transaction transaction = transactionService.deposit(accountNumber, amount, description);
            return new ResponseEntity<>(transaction, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }

    @PostMapping("/withdraw")
    public ResponseEntity<?> withdraw(@RequestBody Map<String, Object> request, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access. Please log in first.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            String accountNumber = (String) request.get("accountNumber");
            BigDecimal amount = new BigDecimal(request.get("amount").toString());
            String description = (String) request.get("description");

            Account account = accountService.getAccountByNumber(accountNumber);
            if (!account.getUser().getId().equals(user.getId())) {
                Map<String, String> response = new HashMap<>();
                response.put("error", "Access Denied: You cannot withdraw from an account you do not own.");
                return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
            }

            Transaction transaction = transactionService.withdraw(accountNumber, amount, description);
            return new ResponseEntity<>(transaction, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }

    @PostMapping("/transfer")
    public ResponseEntity<?> transfer(@RequestBody Map<String, Object> request, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access. Please log in first.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            String sourceAccountNumber = (String) request.get("sourceAccountNumber");
            String targetAccountNumber = (String) request.get("targetAccountNumber");
            BigDecimal amount = new BigDecimal(request.get("amount").toString());
            String description = (String) request.get("description");

            Account sourceAccount = accountService.getAccountByNumber(sourceAccountNumber);
            if (!sourceAccount.getUser().getId().equals(user.getId())) {
                Map<String, String> response = new HashMap<>();
                response.put("error", "Access Denied: You cannot transfer funds from an account you do not own.");
                return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
            }

            Transaction transaction = transactionService.transfer(sourceAccountNumber, targetAccountNumber, amount, description);
            return new ResponseEntity<>(transaction, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }

    @GetMapping("/history/{accountNumber}")
    public ResponseEntity<?> getTransactionHistory(@PathVariable String accountNumber, @AuthenticationPrincipal User user) {
        if (user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("error", "Unauthorized access. Please log in first.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        try {
            Account account = accountService.getAccountByNumber(accountNumber);
            if (!account.getUser().getId().equals(user.getId())) {
                Map<String, String> response = new HashMap<>();
                response.put("error", "Access Denied: You do not own this account.");
                return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
            }

            List<Transaction> transactions = transactionService.getTransactionHistory(accountNumber);
            return new ResponseEntity<>(transactions, HttpStatus.OK);
        } catch (Exception e) {
            Map<String, String> response = new HashMap<>();
            response.put("error", e.getMessage());
            return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
        }
    }
}
