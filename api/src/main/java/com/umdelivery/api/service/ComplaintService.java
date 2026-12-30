package com.umdelivery.api.service;

import com.umdelivery.api.entity.ComplaintEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.exception.ResourceNotFoundException;
import com.umdelivery.api.feedback.ComplaintCategory;
import com.umdelivery.api.feedback.ComplaintRules;
import com.umdelivery.api.feedback.ComplaintStatus;
import com.umdelivery.api.repository.ComplaintRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.security.policy.Action;
import com.umdelivery.api.security.policy.AuthorizationService;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Module 5, UC5.3: file and resolve complaint tickets.
 * The rules themselves live in com.umdelivery.api.feedback (plain Java).
 */
@Service
public class ComplaintService {

    /** What the API returns. Built inside the transaction so no lazy field leaks out. */
    public record ComplaintView(UUID id, UUID orderId, String orderCode, String filedByName, String category,
            String description, String status, String priority, String resolutionNote,
            OffsetDateTime createdAt, OffsetDateTime updatedAt, OffsetDateTime resolvedAt) {
    }

    private static final List<String> ACTIVE = List.of(ComplaintStatus.OPEN.name(), ComplaintStatus.IN_REVIEW.name());

    private final ComplaintRepository complaintRepository;
    private final OrderRepository orderRepository;
    private final CurrentUserService currentUserService;
    private final AuthorizationService authorizationService;

    public ComplaintService(ComplaintRepository complaintRepository,
            OrderRepository orderRepository,
            CurrentUserService currentUserService,
            AuthorizationService authorizationService) {
        this.complaintRepository = complaintRepository;
        this.orderRepository = orderRepository;
        this.currentUserService = currentUserService;
        this.authorizationService = authorizationService;
    }

    /**
     * A sender or the assigned driver of the order files a complaint.
     *
     * @throws IllegalArgumentException invalid category or description (400)
     * @throws AccessDeniedException    caller is an admin or is not part of the order (403)
     * @throws IllegalStateException    the caller already has an active complaint on this order (409)
     */
    @Transactional
    public ComplaintView file(UUID orderId, String categoryText, String descriptionText) {
        ComplaintCategory category = ComplaintCategory.parse(categoryText);
        String description = ComplaintRules.validateDescription(descriptionText);

        UserEntity user = currentUserService.getCurrentUser()
                .orElseThrow(() -> new AccessDeniedException("UNAUTHENTICATED"));
        if (currentUserService.isAdmin()) {
            throw new AccessDeniedException("ADMIN_CANNOT_FILE");
        }

        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + orderId));
        // Only the sender or the assigned driver of this order pass this check.
        authorizationService.authorize(Action.VIEW_RATINGS, order);

        if (complaintRepository.existsActiveByOrderAndUser(orderId, user.getId(), ACTIVE)) {
            throw new IllegalStateException("You already have an open complaint for this order");
        }

        ComplaintEntity c = new ComplaintEntity();
        c.setOrder(order);
        c.setFiledBy(user);
        c.setCategory(category.name());
        c.setDescription(description);
        c.setStatus(ComplaintStatus.OPEN.name());
        c.setPriority(category.defaultPriority().name());
        return toView(complaintRepository.save(c));
    }

    /** Admin sees all complaints, everybody else only the ones they filed. status is optional. */
    @Transactional(readOnly = true)
    public List<ComplaintView> list(String statusText) {
        UserEntity user = currentUserService.getCurrentUser()
                .orElseThrow(() -> new AccessDeniedException("UNAUTHENTICATED"));
        String status = (statusText == null || statusText.isBlank()) ? null : ComplaintStatus.parse(statusText).name();

        List<ComplaintEntity> rows;
        if (currentUserService.isAdmin()) {
            rows = status == null ? complaintRepository.findAllWithRelations()
                    : complaintRepository.findByStatusWithRelations(status);
        } else {
            rows = status == null ? complaintRepository.findByFiledByWithRelations(user.getId())
                    : complaintRepository.findByFiledByAndStatusWithRelations(user.getId(), status);
        }
        return rows.stream().map(this::toView).toList();
    }

    /** Admin only. Moves a complaint to the next status and stores the resolution note. */
    @Transactional
    public ComplaintView changeStatus(UUID complaintId, String newStatusText, String resolutionNote) {
        if (!currentUserService.isAdmin()) {
            throw new AccessDeniedException("ADMIN_ONLY");
        }
        UserEntity admin = currentUserService.getCurrentUser()
                .orElseThrow(() -> new AccessDeniedException("UNAUTHENTICATED"));
        ComplaintStatus next = ComplaintStatus.parse(newStatusText);

        ComplaintEntity c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with ID: " + complaintId));
        ComplaintStatus current = ComplaintStatus.parse(c.getStatus());
        ComplaintRules.validateTransition(current, next, resolutionNote);

        c.setStatus(next.name());
        if (resolutionNote != null && !resolutionNote.isBlank()) {
            c.setResolutionNote(resolutionNote.trim());
        }
        if (next.isFinal()) {
            c.setResolvedBy(admin);
            c.setResolvedAt(OffsetDateTime.now());
        }
        return toView(complaintRepository.save(c));
    }

    private ComplaintView toView(ComplaintEntity c) {
        return new ComplaintView(c.getId(), c.getOrder().getId(), c.getOrder().getOrderCode(),
                c.getFiledBy().getFullName(), c.getCategory(), c.getDescription(), c.getStatus(),
                c.getPriority(), c.getResolutionNote(), c.getCreatedAt(), c.getUpdatedAt(), c.getResolvedAt());
    }
}
