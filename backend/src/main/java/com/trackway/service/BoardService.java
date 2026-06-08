package com.trackway.service;

import com.trackway.dto.*;
import com.trackway.entity.*;
import com.trackway.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BoardService {

    private final BoardRepository boardRepository;
    private final BoardColumnRepository columnRepository;
    private final UserRepository userRepository;
    private final LabelRepository labelRepository;
    private final RoadmapRepository roadmapRepository;
    private final ActivityService activityService;

    private static final List<String> DEFAULT_COLUMNS = List.of("A faire", "En cours", "En revue", "Termine");

    @Transactional(readOnly = true)
    public List<BoardResponse> getBoardsForUser(User user) {
        return boardRepository.findAllByUser(user).stream()
                .map(BoardResponse::summary)
                .toList();
    }

    @Transactional
    public BoardResponse createBoard(BoardRequest request, User owner) {
        Board board = Board.builder()
                .name(request.getName())
                .description(request.getDescription())
                .logo(request.getLogo())
                .category(request.getCategory())
                .owner(owner)
                .build();

        if (request.getMemberIds() != null && !request.getMemberIds().isEmpty()) {
            board.setMembers(new HashSet<>(userRepository.findAllById(request.getMemberIds())));
        }

        boardRepository.save(board);

        for (int i = 0; i < DEFAULT_COLUMNS.size(); i++) {
            BoardColumn column = BoardColumn.builder()
                    .name(DEFAULT_COLUMNS.get(i))
                    .position(i)
                    .board(board)
                    .build();
            board.getColumns().add(column);
        }

        // Creation d'une roadmap liee si demande
        if (Boolean.TRUE.equals(request.getCreateLinkedRoadmap())) {
            String clientName = request.getClientName() != null && !request.getClientName().isBlank()
                    ? request.getClientName() : request.getName();
            Roadmap roadmap = Roadmap.builder()
                    .clientName(clientName)
                    .clientLogo(request.getLogo())
                    .description(request.getRoadmapDescription())
                    .owner(owner)
                    .build();
            roadmapRepository.save(roadmap);
            board.setLinkedRoadmap(roadmap);
        }

        boardRepository.save(board);

        return BoardResponse.from(board);
    }

    @Transactional(readOnly = true)
    public BoardResponse getBoard(Long boardId, User user) {
        Board board = findBoardWithAccess(boardId, user);
        return BoardResponse.from(board);
    }

    @Transactional
    public BoardResponse updateBoard(Long boardId, BoardRequest request, User user) {
        Board board = findBoardWithAccess(boardId, user);
        board.setName(request.getName());
        board.setDescription(request.getDescription());
        board.setLogo(request.getLogo());
        board.setCategory(request.getCategory());

        if (request.getMemberIds() != null) {
            board.setMembers(new HashSet<>(userRepository.findAllById(request.getMemberIds())));
        }

        boardRepository.save(board);
        return BoardResponse.from(board);
    }

    @Transactional
    public void deleteBoard(Long boardId, User user) {
        Board board = findBoardWithAccess(boardId, user);

        // Detacher les labels des tasks pour eviter les violations FK sur task_labels
        for (BoardColumn column : board.getColumns()) {
            for (Task task : column.getTasks()) {
                task.getLabels().clear();
                task.getAssignees().clear();
            }
        }

        // Detacher la roadmap liee si elle existe
        if (board.getLinkedRoadmap() != null) {
            board.setLinkedRoadmap(null);
        }

        // Vider les membres (table de jointure board_members)
        board.getMembers().clear();

        boardRepository.delete(board);
    }

    // --- Colonnes ---

    @Transactional
    public ColumnResponse addColumn(Long boardId, ColumnRequest request, User user) {
        Board board = findBoardWithAccess(boardId, user);
        int nextPosition = board.getColumns().size();

        BoardColumn column = BoardColumn.builder()
                .name(request.getName())
                .position(nextPosition)
                .wipLimit(request.getWipLimit())
                .board(board)
                .build();

        columnRepository.save(column);
        activityService.logColumnCreated(board, user, request.getName());
        return ColumnResponse.from(column);
    }

    @Transactional
    public ColumnResponse updateColumn(Long columnId, ColumnRequest request, User user) {
        BoardColumn column = findColumnWithAccess(columnId, user);
        column.setName(request.getName());
        column.setWipLimit(request.getWipLimit());
        columnRepository.save(column);
        return ColumnResponse.from(column);
    }

    @Transactional
    public void deleteColumn(Long columnId, User user) {
        BoardColumn column = findColumnWithAccess(columnId, user);
        Board board = column.getBoard();
        String columnName = column.getName();
        board.getColumns().remove(column);

        // Recalculer les positions
        for (int i = 0; i < board.getColumns().size(); i++) {
            board.getColumns().get(i).setPosition(i);
        }
        boardRepository.save(board);
        activityService.logColumnDeleted(board, user, columnName);
    }

    @Transactional
    public List<ColumnResponse> reorderColumns(Long boardId, ColumnReorderRequest request, User user) {
        Board board = findBoardWithAccess(boardId, user);
        Map<Long, BoardColumn> columnMap = board.getColumns().stream()
                .collect(Collectors.toMap(BoardColumn::getId, Function.identity()));

        for (int i = 0; i < request.getColumnIds().size(); i++) {
            BoardColumn col = columnMap.get(request.getColumnIds().get(i));
            if (col != null) {
                col.setPosition(i);
            }
        }
        boardRepository.save(board);
        return board.getColumns().stream()
                .sorted((a, b) -> a.getPosition().compareTo(b.getPosition()))
                .map(ColumnResponse::from)
                .toList();
    }

    // --- Labels ---

    @Transactional
    public LabelResponse createLabel(Long boardId, LabelRequest request, User user) {
        Board board = findBoardWithAccess(boardId, user);
        Label label = Label.builder()
                .name(request.getName())
                .color(request.getColor())
                .board(board)
                .build();
        labelRepository.save(label);
        return LabelResponse.from(label);
    }

    public List<LabelResponse> getLabels(Long boardId, User user) {
        findBoardWithAccess(boardId, user);
        return labelRepository.findByBoardId(boardId).stream()
                .map(LabelResponse::from)
                .toList();
    }

    @Transactional
    public void deleteLabel(Long labelId) {
        labelRepository.deleteById(labelId);
    }

    // --- Helpers ---

    public Board findBoardWithAccess(Long boardId, User user) {
        Board board = boardRepository.findById(boardId)
                .orElseThrow(() -> new IllegalArgumentException("Board non trouve"));

        boolean hasAccess = board.getOwner().getId().equals(user.getId())
                || board.getMembers().stream().anyMatch(m -> m.getId().equals(user.getId()))
                || user.getRole().name().equals("ADMIN");

        if (!hasAccess) {
            throw new IllegalArgumentException("Acces refuse a ce board");
        }
        return board;
    }

    private BoardColumn findColumnWithAccess(Long columnId, User user) {
        BoardColumn column = columnRepository.findById(columnId)
                .orElseThrow(() -> new IllegalArgumentException("Colonne non trouvee"));
        findBoardWithAccess(column.getBoard().getId(), user);
        return column;
    }
}
